import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { NETWORK_PROVIDERS, type ProviderType } from './server/providers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// Health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nexwave', timestamp: new Date().toISOString() });
});

// List hardware integration providers and honest configuration states
app.get('/api/providers', async (_req, res) => {
  try {
    const entries = await Promise.all(
      Object.values(NETWORK_PROVIDERS).map(async (provider) => {
        const status = await provider.getStatusSummary();
        return {
          type: provider.type,
          displayName: provider.displayName,
          capabilities: provider.supportedCapabilities,
          reachable: status.reachable,
          simulated: status.simulated,
          note: status.note,
        };
      }),
    );
    res.json({ providers: entries });
  } catch (err) {
    console.error('Failed to list providers:', err);
    res.status(500).json({ error: 'Unable to load provider adapters' });
  }
});

const providerParamSchema = z.enum(['demo', 'mikrotik', 'omada', 'unifi']);

app.post('/api/providers/:type/test', async (req, res) => {
  const parsed = providerParamSchema.safeParse(req.params.type);
  if (!parsed.success) {
    res.status(400).json({ error: 'Unsupported provider type' });
    return;
  }
  const providerType: ProviderType = parsed.data;
  try {
    const result = await NETWORK_PROVIDERS[providerType].testConnectivity();
    res.json(result);
  } catch (err) {
    console.error('Provider test failed:', err);
    res.status(500).json({ error: 'Provider connectivity test failed' });
  }
});

// --- Simulated Telemetry Engine & WebSocket Broadcast ---
interface TelemetryPoint {
  timestamp: string;
  label: string;
  downloadMbps: number;
  uploadMbps: number;
  activeClients: number;
  packetLossPct: number;
  latencyMs: number;
  simulated: true;
  routerDeltas: Array<{
    id: string;
    cpuPercent: number;
    memoryPercent: number;
    downloadMbps: number;
    uploadMbps: number;
  }>;
}

const seedRouterState = [
  { id: 'rtr-hq-core', cpu: 28, mem: 46, dl: 642, ul: 218 },
  { id: 'rtr-hq-edge', cpu: 34, mem: 58, dl: 384, ul: 142 },
  { id: 'rtr-harbor-main', cpu: 78, mem: 81, dl: 295, ul: 109 },
  { id: 'rtr-harbor-bak', cpu: 0, mem: 0, dl: 0, ul: 0 },
  { id: 'rtr-north-core', cpu: 21, mem: 41, dl: 512, ul: 194 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function generateTelemetryTick(seq: number): TelemetryPoint {
  const now = new Date();
  const label = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const routerDeltas = seedRouterState.map((r, idx) => {
    if (r.id === 'rtr-harbor-bak') {
      return { id: r.id, cpuPercent: 0, memoryPercent: 0, downloadMbps: 0, uploadMbps: 0 };
    }
    const wave = Math.sin((seq + idx * 1.3) * 0.45);
    const jitter = (Math.random() - 0.5) * 6;
    const cpuPercent = Math.round(clamp(r.cpu + wave * 6 + jitter, 8, 95));
    const memoryPercent = Math.round(clamp(r.mem + wave * 2.5 + jitter * 0.3, 22, 92));
    const downloadMbps = Math.round(clamp(r.dl + wave * 65 + jitter * 14, 60, 1400));
    const uploadMbps = Math.round(clamp(r.ul + wave * 28 + jitter * 6, 20, 600));
    return { id: r.id, cpuPercent, memoryPercent, downloadMbps, uploadMbps };
  });

  const downloadMbps = routerDeltas.reduce((sum, d) => sum + d.downloadMbps, 0);
  const uploadMbps = routerDeltas.reduce((sum, d) => sum + d.uploadMbps, 0);

  return {
    timestamp: now.toISOString(),
    label,
    downloadMbps,
    uploadMbps,
    activeClients: Math.round(25 + Math.sin(seq * 0.25) * 2),
    packetLossPct: Number(clamp(0.08 + Math.abs(Math.sin(seq * 0.35)) * 0.14, 0.02, 0.6).toFixed(2)),
    latencyMs: Math.round(clamp(11 + Math.sin(seq * 0.4) * 3.5, 6, 28)),
    simulated: true,
    routerDeltas,
  };
}

let telemetrySeq = 0;
const telemetryRing: TelemetryPoint[] = Array.from({ length: 18 }, (_, i) => {
  const tick = generateTelemetryTick(i);
  const d = new Date(Date.now() - (17 - i) * 3000);
  tick.timestamp = d.toISOString();
  tick.label = d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  telemetrySeq = i + 1;
  return tick;
});

app.get('/api/telemetry/snapshot', (_req, res) => {
  res.json({ simulated: true, points: telemetryRing });
});

async function startServer() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket) => {
    // Send initial history immediately so charts populate cleanly
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(
        JSON.stringify({
          type: 'telemetry:init',
          simulated: true,
          points: telemetryRing,
        }),
      );
    }

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string };
        if (msg.type === 'ping' && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch {
        // Ignore malformed frames
      }
    });
  });

  // Broadcast live simulated telemetry deltas every 3 seconds
  const interval = setInterval(() => {
    const tick = generateTelemetryTick(telemetrySeq++);
    telemetryRing.push(tick);
    if (telemetryRing.length > 24) telemetryRing.shift();
    if (wss.clients.size === 0) return;

    const payload = JSON.stringify({ type: 'telemetry:tick', tick });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }, 3000);

  server.on('close', () => clearInterval(interval));

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXWAVE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXWAVE server:', err);
  process.exit(1);
});
