export type ProviderType = 'demo' | 'mikrotik' | 'omada' | 'unifi';

export interface ProviderTestResult {
  provider: ProviderType;
  connected: boolean;
  simulated: boolean;
  latencyMs: number | null;
  message: string;
  capabilities: string[];
  checkedAt: string;
}

export interface NetworkProviderAdapter {
  readonly type: ProviderType;
  readonly displayName: string;
  readonly supportedCapabilities: string[];
  testConnectivity(targetHost?: string): Promise<ProviderTestResult>;
  getStatusSummary(): Promise<{ reachable: boolean; simulated: boolean; note: string }>;
}

class DemoSimulationProvider implements NetworkProviderAdapter {
  readonly type: ProviderType = 'demo';
  readonly displayName = 'NEXWAVE Simulation Provider';
  readonly supportedCapabilities = [
    'getRouterStatus',
    'discoverClients',
    'getBandwidthStats',
    'updateWifiConfig',
    'blockDevice',
    'unblockDevice',
    'disconnectClient',
    'applyBandwidthPolicy',
  ];

  async testConnectivity(): Promise<ProviderTestResult> {
    const latencyMs = Math.max(1, Math.round(2 + Math.random() * 4));
    return {
      provider: this.type,
      connected: true,
      simulated: true,
      latencyMs,
      message: `Simulated loopback test succeeded (${latencyMs} ms RTT). No physical router was contacted.`,
      capabilities: this.supportedCapabilities,
      checkedAt: new Date().toISOString(),
    };
  }

  async getStatusSummary() {
    return {
      reachable: true,
      simulated: true,
      note: 'Active simulation engine generating live WebSocket telemetry deltas.',
    };
  }
}

class UnconfiguredHardwareAdapter implements NetworkProviderAdapter {
  readonly type: ProviderType;
  readonly displayName: string;
  readonly supportedCapabilities: string[];
  private readonly envHint: string;

  constructor(type: ProviderType, displayName: string, envHint: string, capabilities: string[]) {
    this.type = type;
    this.displayName = displayName;
    this.envHint = envHint;
    this.supportedCapabilities = capabilities;
  }

  async testConnectivity(): Promise<ProviderTestResult> {
    return {
      provider: this.type,
      connected: false,
      simulated: false,
      latencyMs: null,
      message: `${this.displayName} is not configured on this server. Set ${this.envHint} in server environment variables before enabling live controller actions.`,
      capabilities: this.supportedCapabilities,
      checkedAt: new Date().toISOString(),
    };
  }

  async getStatusSummary() {
    return {
      reachable: false,
      simulated: false,
      note: `Awaiting server-side credentials (${this.envHint}).`,
    };
  }
}

export const NETWORK_PROVIDERS: Record<ProviderType, NetworkProviderAdapter> = {
  demo: new DemoSimulationProvider(),
  mikrotik: new UnconfiguredHardwareAdapter(
    'mikrotik',
    'MikroTik RouterOS REST API',
    'MIKROTIK_HOST, MIKROTIK_USER, MIKROTIK_PASSWORD',
    ['getRouterStatus', 'discoverClients', 'getBandwidthStats', 'blockDevice', 'applyBandwidthPolicy'],
  ),
  omada: new UnconfiguredHardwareAdapter(
    'omada',
    'TP-Link Omada SDN Controller',
    'OMADA_BASE_URL, OMADA_CLIENT_ID, OMADA_CLIENT_SECRET',
    ['getRouterStatus', 'discoverClients', 'getBandwidthStats', 'updateWifiConfig', 'disconnectClient'],
  ),
  unifi: new UnconfiguredHardwareAdapter(
    'unifi',
    'Ubiquiti UniFi Network API',
    'UNIFI_BASE_URL, UNIFI_API_KEY',
    ['getRouterStatus', 'discoverClients', 'getBandwidthStats', 'updateWifiConfig', 'blockDevice', 'unblockDevice'],
  ),
};
