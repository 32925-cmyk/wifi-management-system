# NEXWAVE — Enterprise WiFi Management System

*Smart WiFi. Total Control.*

## Overview
NEXWAVE is a full-stack WiFi management console covering multi-site networks, routers, access points, connected clients, bandwidth shaping, real-time analytics, interactive React Flow topology, security alerts, audit logging, captive guest WiFi, printable QR vouchers, customers, subscription plans, and billing.

## Architecture
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (dark mode default + light mode), Framer Motion, Recharts, React Flow (`@xyflow/react`), React Hook Form + Zod, Lucide React.
- **Backend**: Express + WebSocket (`ws`) server on port `3000` (`server.ts`) broadcasting simulated live telemetry deltas and exposing hardware provider adapter endpoints (`/api/providers`, `/api/providers/:type/test`).
- **Persistence & Auth**: Firebase Authentication (Google Sign-In) and Cloud Firestore with tenant-isolated security rules (`firestore.rules`) and schema blueprint (`firebase-blueprint.json`).
- **Hardware Providers**: Active `DemoSimulationProvider` plus unconfigured adapters for MikroTik RouterOS REST API, TP-Link Omada Controller, and Ubiquiti UniFi Network API. Unconfigured adapters report honestly rather than simulating physical router responses.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm start
```

## Hardware Controller Secrets (Optional)
Configure real controller credentials strictly as server-side environment variables:
- `MIKROTIK_HOST`, `MIKROTIK_USER`, `MIKROTIK_PASSWORD`
- `OMADA_BASE_URL`, `OMADA_CLIENT_ID`, `OMADA_CLIENT_SECRET`
- `UNIFI_BASE_URL`, `UNIFI_API_KEY`
