import type {
  AccessPoint,
  AlertItem,
  AuditLogEntry,
  ConnectedClient,
  Customer,
  IntegrationConfig,
  NotificationItem,
  PaymentRecord,
  RouterDevice,
  Site,
  Subscription,
  SubscriptionPlan,
  TelemetryRecord,
  Voucher,
  WifiNetwork,
  WorkspaceConfig,
} from '../types/nexwave.ts';

function isoDaysAgo(days: number, hourOffset = 10): string {
  const d = new Date(Date.now() - days * 86400_000);
  d.setHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function isoDaysFromNow(days: number): string {
  const d = new Date(Date.now() + days * 86400_000);
  return d.toISOString();
}

function dateKeyDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86400_000);
  return d.toISOString().slice(0, 10);
}

export interface NexwaveSeedBundle {
  workspace: WorkspaceConfig;
  sites: Site[];
  networks: WifiNetwork[];
  routers: RouterDevice[];
  accessPoints: AccessPoint[];
  clients: ConnectedClient[];
  customers: Customer[];
  plans: SubscriptionPlan[];
  subscriptions: Subscription[];
  vouchers: Voucher[];
  payments: PaymentRecord[];
  alerts: AlertItem[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  integrations: IntegrationConfig[];
  telemetryHistory: TelemetryRecord[];
}

export function buildSeedBundle(ownerId: string, actorEmail: string): NexwaveSeedBundle {
  const workspace: WorkspaceConfig = {
    id: ownerId,
    name: 'NEXWAVE Metro Operations',
    ownerId,
    demoSeeded: true,
    guestPortalTitle: 'NEXWAVE Guest High-Speed WiFi',
    guestPortalTerms:
      'Access is provided for authorized visitors. Traffic is rate-limited and monitored for network security compliance. Do not engage in unlawful downloads or unauthorized scanning.',
    guestPortalSessionMinutes: 240,
    guestPortalEnabled: true,
    notifyCritical: true,
    notifyWarning: true,
    notifyNewDevice: true,
    notifyHighBandwidth: true,
    updatedAt: new Date().toISOString(),
  };

  const sites: Site[] = [
    {
      id: 'site-hq',
      name: 'Metro HQ Campus',
      city: 'San Francisco',
      address: '450 Mission St, Floor 12',
      timezone: 'America/Los_Angeles',
      status: 'online',
      ownerId,
      createdAt: isoDaysAgo(180),
    },
    {
      id: 'site-harbor',
      name: 'Harbor Tech Plaza',
      city: 'Seattle',
      address: '1201 Third Ave, Suite 400',
      timezone: 'America/Los_Angeles',
      status: 'degraded',
      ownerId,
      createdAt: isoDaysAgo(140),
    },
    {
      id: 'site-north',
      name: 'Northgate Residence Hub',
      city: 'Austin',
      address: '800 Congress Ave, Tower B',
      timezone: 'America/Chicago',
      status: 'online',
      ownerId,
      createdAt: isoDaysAgo(95),
    },
  ];

  const networks: WifiNetwork[] = [
    {
      id: 'net-corp-hq',
      siteId: 'site-hq',
      name: 'Corporate Core',
      ssid: 'NEXWAVE-CORP',
      securityMode: 'WPA2-Enterprise',
      passphraseHint: '802.1X RADIUS',
      band: '6 GHz Tri-Band',
      vlanId: 10,
      downloadLimitMbps: 1000,
      uploadLimitMbps: 500,
      isGuest: false,
      enabled: true,
      ownerId,
      createdAt: isoDaysAgo(170),
    },
    {
      id: 'net-guest-hq',
      siteId: 'site-hq',
      name: 'Visitor Portal HQ',
      ssid: 'NEXWAVE-GUEST',
      securityMode: 'Open-Portal',
      passphraseHint: 'Voucher / Captive',
      band: 'Dual-Band',
      vlanId: 30,
      downloadLimitMbps: 50,
      uploadLimitMbps: 25,
      isGuest: true,
      enabled: true,
      ownerId,
      createdAt: isoDaysAgo(160),
    },
    {
      id: 'net-iot-hq',
      siteId: 'site-hq',
      name: 'Facility Telemetry & IoT',
      ssid: 'NEXWAVE-IOT',
      securityMode: 'WPA3-Personal',
      passphraseHint: 'vault:iot-psk',
      band: '2.4 GHz',
      vlanId: 40,
      downloadLimitMbps: 25,
      uploadLimitMbps: 15,
      isGuest: false,
      enabled: true,
      ownerId,
      createdAt: isoDaysAgo(150),
    },
    {
      id: 'net-harbor-office',
      siteId: 'site-harbor',
      name: 'Harbor Tenant Mesh',
      ssid: 'HARBOR-PRO',
      securityMode: 'WPA2/WPA3-Mixed',
      passphraseHint: 'vault:harbor-psk',
      band: 'Dual-Band',
      vlanId: 20,
      downloadLimitMbps: 400,
      uploadLimitMbps: 200,
      isGuest: false,
      enabled: true,
      ownerId,
      createdAt: isoDaysAgo(120),
    },
    {
      id: 'net-north-res',
      siteId: 'site-north',
      name: 'Northgate Residential',
      ssid: 'NORTHGATE-FIBER',
      securityMode: 'WPA3-Personal',
      passphraseHint: 'vault:north-psk',
      band: '5 GHz',
      vlanId: 50,
      downloadLimitMbps: 600,
      uploadLimitMbps: 300,
      isGuest: false,
      enabled: true,
      ownerId,
      createdAt: isoDaysAgo(90),
    },
  ];

  const routers: RouterDevice[] = [
    {
      id: 'rtr-hq-core',
      siteId: 'site-hq',
      name: 'HQ-GW-CORE-01',
      manufacturer: 'MikroTik',
      model: 'CCR2116-12G-4S+',
      ipAddress: '10.10.0.1',
      macAddress: '48:A9:8A:11:4C:01',
      firmware: 'RouterOS 7.15.2',
      providerType: 'demo',
      status: 'online',
      uptimeSeconds: 4128900,
      cpuPercent: 28,
      memoryPercent: 46,
      downloadMbps: 642,
      uploadMbps: 218,
      ownerId,
      createdAt: isoDaysAgo(180),
    },
    {
      id: 'rtr-hq-edge',
      siteId: 'site-hq',
      name: 'HQ-GW-EDGE-02',
      manufacturer: 'Ubiquiti',
      model: 'UDM Pro Max',
      ipAddress: '10.10.0.2',
      macAddress: 'E4:38:83:20:9A:02',
      firmware: 'UniFi OS 4.0.6',
      providerType: 'demo',
      status: 'online',
      uptimeSeconds: 2984200,
      cpuPercent: 34,
      memoryPercent: 58,
      downloadMbps: 384,
      uploadMbps: 142,
      ownerId,
      createdAt: isoDaysAgo(155),
    },
    {
      id: 'rtr-harbor-main',
      siteId: 'site-harbor',
      name: 'HRB-GW-01',
      manufacturer: 'TP-Link',
      model: 'Omada ER8411',
      ipAddress: '10.20.0.1',
      macAddress: '5C:A6:E6:77:B2:10',
      firmware: 'Omada 1.2.1',
      providerType: 'demo',
      status: 'degraded',
      uptimeSeconds: 842100,
      cpuPercent: 78,
      memoryPercent: 81,
      downloadMbps: 295,
      uploadMbps: 109,
      ownerId,
      createdAt: isoDaysAgo(130),
    },
    {
      id: 'rtr-harbor-bak',
      siteId: 'site-harbor',
      name: 'HRB-GW-FAILOVER',
      manufacturer: 'MikroTik',
      model: 'RB5009UG+S+IN',
      ipAddress: '10.20.0.2',
      macAddress: 'DC:2C:6E:42:19:FF',
      firmware: 'RouterOS 7.14.3',
      providerType: 'demo',
      status: 'offline',
      uptimeSeconds: 0,
      cpuPercent: 0,
      memoryPercent: 0,
      downloadMbps: 0,
      uploadMbps: 0,
      ownerId,
      createdAt: isoDaysAgo(110),
    },
    {
      id: 'rtr-north-core',
      siteId: 'site-north',
      name: 'NGT-GW-01',
      manufacturer: 'Ubiquiti',
      model: 'UXG-Fiber',
      ipAddress: '10.30.0.1',
      macAddress: '70:A7:41:5E:80:04',
      firmware: 'UniFi OS 4.1.2',
      providerType: 'demo',
      status: 'online',
      uptimeSeconds: 5193400,
      cpuPercent: 21,
      memoryPercent: 41,
      downloadMbps: 512,
      uploadMbps: 194,
      ownerId,
      createdAt: isoDaysAgo(95),
    },
  ];

  const accessPoints: AccessPoint[] = [
    { id: 'ap-hq-1', siteId: 'site-hq', routerId: 'rtr-hq-core', name: 'HQ-Lobby-AP01', model: 'U7 Pro Max', ipAddress: '10.10.1.11', macAddress: 'D8:B3:70:11:00:01', channel: 'Ch 36 · 80MHz', status: 'online', clientsCount: 6, ownerId },
    { id: 'ap-hq-2', siteId: 'site-hq', routerId: 'rtr-hq-core', name: 'HQ-Eng-East-AP02', model: 'U7 Pro Max', ipAddress: '10.10.1.12', macAddress: 'D8:B3:70:11:00:02', channel: 'Ch 149 · 160MHz', status: 'online', clientsCount: 5, ownerId },
    { id: 'ap-hq-3', siteId: 'site-hq', routerId: 'rtr-hq-edge', name: 'HQ-Conf-Center-AP03', model: 'U6 Enterprise', ipAddress: '10.10.1.13', macAddress: 'D8:B3:70:11:00:03', channel: 'Ch 6 · 20MHz', status: 'online', clientsCount: 4, ownerId },
    { id: 'ap-hrb-1', siteId: 'site-harbor', routerId: 'rtr-harbor-main', name: 'HRB-Floor4-AP01', model: 'EAP670 v2', ipAddress: '10.20.1.11', macAddress: 'A8:42:A1:22:00:01', channel: 'Ch 44 · 80MHz', status: 'online', clientsCount: 4, ownerId },
    { id: 'ap-hrb-2', siteId: 'site-harbor', routerId: 'rtr-harbor-main', name: 'HRB-Dock-AP02', model: 'EAP650-Outdoor', ipAddress: '10.20.1.12', macAddress: 'A8:42:A1:22:00:02', channel: 'Ch 11 · 20MHz', status: 'degraded', clientsCount: 3, ownerId },
    { id: 'ap-hrb-3', siteId: 'site-harbor', routerId: 'rtr-harbor-bak', name: 'HRB-Storage-AP03', model: 'EAP650', ipAddress: '10.20.1.13', macAddress: 'A8:42:A1:22:00:03', channel: 'Ch 1 · 20MHz', status: 'offline', clientsCount: 0, ownerId },
    { id: 'ap-ngt-1', siteId: 'site-north', routerId: 'rtr-north-core', name: 'NGT-TowerB-L1', model: 'U7 Pro', ipAddress: '10.30.1.11', macAddress: 'D8:B3:70:33:00:01', channel: 'Ch 157 · 80MHz', status: 'online', clientsCount: 5, ownerId },
    { id: 'ap-ngt-2', siteId: 'site-north', routerId: 'rtr-north-core', name: 'NGT-PoolDeck-AP02', model: 'U6 Mesh', ipAddress: '10.30.1.12', macAddress: 'D8:B3:70:33:00:02', channel: 'Ch 40 · 80MHz', status: 'online', clientsCount: 3, ownerId },
  ];

  const clientSpecs: Array<{
    name: string;
    deviceType: ConnectedClient['deviceType'];
    vendor: string;
    siteId: string;
    networkId: string;
    apId: string;
    status: ConnectedClient['status'];
    trust: ConnectedClient['trustLevel'];
    dl: number;
    ul: number;
    dlLim: number;
    ulLim: number;
    quota: number;
    priority: ConnectedClient['priority'];
  }> = [
    { name: 'MacBook Pro — Elena M.', deviceType: 'laptop', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-2', status: 'connected', trust: 'trusted', dl: 18420, ul: 4320, dlLim: 500, ulLim: 250, quota: 80, priority: 'high' },
    { name: 'ThinkPad X1 — Devon K.', deviceType: 'laptop', vendor: 'Lenovo', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-2', status: 'connected', trust: 'trusted', dl: 14210, ul: 3910, dlLim: 350, ulLim: 150, quota: 60, priority: 'high' },
    { name: 'iPhone 16 Pro — Priya S.', deviceType: 'phone', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-1', status: 'connected', trust: 'trusted', dl: 5420, ul: 1120, dlLim: 150, ulLim: 60, quota: 20, priority: 'normal' },
    { name: 'Pixel 9 Pro — Marcus T.', deviceType: 'phone', vendor: 'Google', siteId: 'site-hq', networkId: 'net-guest-hq', apId: 'ap-hq-1', status: 'connected', trust: 'unknown', dl: 3180, ul: 640, dlLim: 50, ulLim: 25, quota: 10, priority: 'low' },
    { name: 'Boardroom Display 75"', deviceType: 'tv', vendor: 'Samsung', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-3', status: 'connected', trust: 'trusted', dl: 22940, ul: 980, dlLim: 200, ulLim: 50, quota: 100, priority: 'high' },
    { name: 'iPad Pro — Design Lab', deviceType: 'tablet', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-2', status: 'connected', trust: 'trusted', dl: 6150, ul: 1420, dlLim: 200, ulLim: 80, quota: 30, priority: 'normal' },
    { name: 'HVAC Controller North', deviceType: 'iot', vendor: 'Honeywell', siteId: 'site-hq', networkId: 'net-iot-hq', apId: 'ap-hq-1', status: 'connected', trust: 'trusted', dl: 420, ul: 390, dlLim: 10, ulLim: 10, quota: 5, priority: 'high' },
    { name: 'Badge Reader Entry-02', deviceType: 'iot', vendor: 'HID', siteId: 'site-hq', networkId: 'net-iot-hq', apId: 'ap-hq-1', status: 'connected', trust: 'trusted', dl: 210, ul: 180, dlLim: 10, ulLim: 10, quota: 5, priority: 'high' },
    { name: 'Unrecognized Linux Host', deviceType: 'laptop', vendor: 'Intel', siteId: 'site-hq', networkId: 'net-guest-hq', apId: 'ap-hq-3', status: 'blocked', trust: 'flagged', dl: 9840, ul: 7120, dlLim: 20, ulLim: 10, quota: 10, priority: 'low' },
    { name: 'Galaxy Tab S9 — Kiosk', deviceType: 'tablet', vendor: 'Samsung', siteId: 'site-hq', networkId: 'net-guest-hq', apId: 'ap-hq-1', status: 'connected', trust: 'trusted', dl: 1890, ul: 320, dlLim: 50, ulLim: 20, quota: 15, priority: 'normal' },
    { name: 'Mac Studio — Render 01', deviceType: 'laptop', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-2', status: 'connected', trust: 'trusted', dl: 31240, ul: 14820, dlLim: 800, ulLim: 400, quota: 150, priority: 'high' },
    { name: 'Conference Cam Bar A', deviceType: 'iot', vendor: 'Logitech', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-3', status: 'connected', trust: 'trusted', dl: 8420, ul: 6810, dlLim: 100, ulLim: 100, quota: 40, priority: 'high' },
    { name: 'iPhone 15 — Visitor 14', deviceType: 'phone', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-guest-hq', apId: 'ap-hq-1', status: 'paused', trust: 'unknown', dl: 2140, ul: 420, dlLim: 30, ulLim: 15, quota: 5, priority: 'low' },
    { name: 'Apple TV 4K — Lounge', deviceType: 'tv', vendor: 'Apple', siteId: 'site-hq', networkId: 'net-guest-hq', apId: 'ap-hq-3', status: 'connected', trust: 'trusted', dl: 15640, ul: 610, dlLim: 100, ulLim: 25, quota: 50, priority: 'normal' },
    { name: 'Surface Laptop — Hana R.', deviceType: 'laptop', vendor: 'Microsoft', siteId: 'site-hq', networkId: 'net-corp-hq', apId: 'ap-hq-2', status: 'connected', trust: 'trusted', dl: 7940, ul: 1850, dlLim: 300, ulLim: 120, quota: 40, priority: 'normal' },
    { name: 'Harbor POS Terminal 1', deviceType: 'tablet', vendor: 'Square', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-1', status: 'connected', trust: 'trusted', dl: 1240, ul: 780, dlLim: 50, ulLim: 30, quota: 15, priority: 'high' },
    { name: 'Dell XPS 15 — Omar Z.', deviceType: 'laptop', vendor: 'Dell', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-1', status: 'connected', trust: 'trusted', dl: 19380, ul: 5410, dlLim: 250, ulLim: 120, quota: 60, priority: 'normal' },
    { name: 'iPhone 16 — Claire B.', deviceType: 'phone', vendor: 'Apple', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-1', status: 'connected', trust: 'trusted', dl: 3910, ul: 820, dlLim: 100, ulLim: 40, quota: 20, priority: 'normal' },
    { name: 'Dock Security Camera 4', deviceType: 'iot', vendor: 'Axis', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-2', status: 'connected', trust: 'trusted', dl: 2150, ul: 16480, dlLim: 50, ulLim: 80, quota: 80, priority: 'high' },
    { name: 'Smart Thermostat — B2', deviceType: 'iot', vendor: 'Ecobee', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-2', status: 'disconnected', trust: 'trusted', dl: 180, ul: 160, dlLim: 10, ulLim: 10, quota: 2, priority: 'low' },
    { name: 'Unknown Android Phone', deviceType: 'phone', vendor: 'OnePlus', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-2', status: 'paused', trust: 'flagged', dl: 6410, ul: 2980, dlLim: 25, ulLim: 10, quota: 8, priority: 'low' },
    { name: 'LG OLED — Harbor Lobby', deviceType: 'tv', vendor: 'LG', siteId: 'site-harbor', networkId: 'net-harbor-office', apId: 'ap-hrb-1', status: 'connected', trust: 'trusted', dl: 11890, ul: 390, dlLim: 80, ulLim: 20, quota: 40, priority: 'normal' },
    { name: 'MacBook Air — Liam W.', deviceType: 'laptop', vendor: 'Apple', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-1', status: 'connected', trust: 'trusted', dl: 16420, ul: 3420, dlLim: 300, ulLim: 150, quota: 80, priority: 'normal' },
    { name: 'Sony Bravia — Apt 14B', deviceType: 'tv', vendor: 'Sony', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-1', status: 'connected', trust: 'trusted', dl: 28940, ul: 940, dlLim: 150, ulLim: 30, quota: 120, priority: 'normal' },
    { name: 'iPad Air — Apt 14B', deviceType: 'tablet', vendor: 'Apple', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-1', status: 'connected', trust: 'trusted', dl: 4120, ul: 780, dlLim: 120, ulLim: 50, quota: 25, priority: 'normal' },
    { name: 'iPhone 16 — Nora P.', deviceType: 'phone', vendor: 'Apple', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-2', status: 'connected', trust: 'trusted', dl: 4980, ul: 1320, dlLim: 150, ulLim: 60, quota: 25, priority: 'normal' },
    { name: 'Galaxy S24 — Tariq H.', deviceType: 'phone', vendor: 'Samsung', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-2', status: 'connected', trust: 'trusted', dl: 6210, ul: 1840, dlLim: 150, ulLim: 60, quota: 25, priority: 'normal' },
    { name: 'Pool Audio Bridge', deviceType: 'iot', vendor: 'Sonos', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-2', status: 'connected', trust: 'trusted', dl: 2340, ul: 420, dlLim: 40, ulLim: 15, quota: 20, priority: 'low' },
    { name: 'ASUS ROG — Apt 11A', deviceType: 'laptop', vendor: 'ASUS', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-1', status: 'connected', trust: 'trusted', dl: 34210, ul: 9810, dlLim: 500, ulLim: 200, quota: 150, priority: 'high' },
    { name: 'Smart Lock Gateway', deviceType: 'iot', vendor: 'August', siteId: 'site-north', networkId: 'net-north-res', apId: 'ap-ngt-1', status: 'connected', trust: 'trusted', dl: 140, ul: 110, dlLim: 10, ulLim: 10, quota: 2, priority: 'high' },
  ];

  const clients: ConnectedClient[] = clientSpecs.map((spec, idx) => {
    const hex = (idx + 17).toString(16).toUpperCase().padStart(2, '0');
    const siteOctet = spec.siteId === 'site-hq' ? '10' : spec.siteId === 'site-harbor' ? '20' : '30';
    return {
      id: `cli-${String(idx + 1).padStart(2, '0')}`,
      siteId: spec.siteId,
      networkId: spec.networkId,
      accessPointId: spec.apId,
      name: spec.name,
      deviceType: spec.deviceType,
      vendor: spec.vendor,
      macAddress: `AC:84:C6:${siteOctet}:B${idx % 9}:${hex}`,
      ipAddress: `10.${siteOctet}.2.${40 + idx}`,
      status: spec.status,
      trustLevel: spec.trust,
      signalDbm: -42 - ((idx * 7) % 34),
      connectedSeconds: 1800 + idx * 2410,
      downloadMb: spec.dl,
      uploadMb: spec.ul,
      downloadLimitMbps: spec.dlLim,
      uploadLimitMbps: spec.ulLim,
      dailyQuotaGb: spec.quota,
      priority: spec.priority,
      lastActivity: isoDaysAgo(0, Math.max(0, 14 - (idx % 6))),
      ownerId,
    };
  });

  const plans: SubscriptionPlan[] = [
    { id: 'plan-starter', name: 'Starter Fiber 100', targetAudience: 'For studios and small suites', downloadMbps: 100, uploadMbps: 50, monthlyQuotaGb: 500, durationDays: 30, priceUsd: 49, active: true, ownerId },
    { id: 'plan-pro', name: 'Business Pro 300', targetAudience: 'For growing teams and tenants', downloadMbps: 300, uploadMbps: 150, monthlyQuotaGb: 2000, durationDays: 30, priceUsd: 119, active: true, ownerId },
    { id: 'plan-ent', name: 'Enterprise 1G', targetAudience: 'For high-density operations', downloadMbps: 1000, uploadMbps: 500, monthlyQuotaGb: 10000, durationDays: 30, priceUsd: 299, active: true, ownerId },
    { id: 'plan-res', name: 'Resident Flex 500', targetAudience: 'For apartment and campus living', downloadMbps: 500, uploadMbps: 250, monthlyQuotaGb: 4000, durationDays: 30, priceUsd: 79, active: true, ownerId },
  ];

  const customerRows: Array<[string, string, string, string, string, string, Customer['status'], number]> = [
    ['Elena Morales', 'elena.m@meridianstudio.io', '+1 415-555-0142', 'site-hq', 'net-corp-hq', 'plan-ent', 'active', 1840],
    ['Devon Kowalski', 'dkowalski@cobaltlabs.co', '+1 415-555-0188', 'site-hq', 'net-corp-hq', 'plan-pro', 'active', 912],
    ['Priya Subramanian', 'priya@vervecapital.com', '+1 415-555-0194', 'site-hq', 'net-corp-hq', 'plan-pro', 'active', 640],
    ['Marcus Thorne', 'mthorne@northwind.net', '+1 415-555-0117', 'site-hq', 'net-guest-hq', 'plan-starter', 'active', 218],
    ['Hana Sato', 'hana@kinetixdesign.io', '+1 415-555-0165', 'site-hq', 'net-corp-hq', 'plan-ent', 'active', 2410],
    ['Omar Zayed', 'omar@harborshipping.co', '+1 206-555-0123', 'site-harbor', 'net-harbor-office', 'plan-pro', 'active', 1120],
    ['Claire Bennett', 'claire@pugetmedia.com', '+1 206-555-0176', 'site-harbor', 'net-harbor-office', 'plan-starter', 'active', 385],
    ['Julian Reyes', 'jreyes@cascadecargo.org', '+1 206-555-0155', 'site-harbor', 'net-harbor-office', 'plan-pro', 'suspended', 1490],
    ['Sophia Lindholm', 'sophia@fjordcoffee.co', '+1 206-555-0130', 'site-harbor', 'net-harbor-office', 'plan-starter', 'active', 294],
    ['Noah Gallagher', 'ngallagher@soundbytes.io', '+1 206-555-0182', 'site-harbor', 'net-harbor-office', 'plan-ent', 'pending', 95],
    ['Liam Walsh', 'liam.walsh@example.com', '+1 512-555-0148', 'site-north', 'net-north-res', 'plan-res', 'active', 762],
    ['Nora Patel', 'nora.patel@example.com', '+1 512-555-0169', 'site-north', 'net-north-res', 'plan-res', 'active', 540],
    ['Tariq Hassan', 'tariq.h@example.com', '+1 512-555-0121', 'site-north', 'net-north-res', 'plan-res', 'active', 890],
    ['Maya Chen', 'maya.chen@example.com', '+1 512-555-0174', 'site-north', 'net-north-res', 'plan-starter', 'active', 412],
    ['Owen Becker', 'owen.becker@example.com', '+1 512-555-0139', 'site-north', 'net-north-res', 'plan-res', 'suspended', 1104],
  ];

  const customers: Customer[] = customerRows.map(([fullName, email, phone, siteId, networkId, planId, status, monthlyUsageGb], idx) => ({
    id: `cust-${String(idx + 1).padStart(2, '0')}`,
    siteId,
    networkId,
    planId,
    fullName,
    email,
    phone,
    address: siteId === 'site-hq' ? `450 Mission St, Ste ${1200 + idx}` : siteId === 'site-harbor' ? `1201 Third Ave, Ste ${400 + idx}` : `800 Congress Ave, Apt ${1000 + idx}`,
    status,
    monthlyUsageGb,
    registeredAt: isoDaysAgo(150 - idx * 7),
    ownerId,
  }));

  const subscriptions: Subscription[] = customers.map((cust, idx) => ({
    id: `sub-${String(idx + 1).padStart(2, '0')}`,
    customerId: cust.id,
    planId: cust.planId || 'plan-starter',
    status: cust.status === 'suspended' ? 'suspended' : idx % 5 === 3 ? 'expiring' : idx === 9 ? 'expired' : 'active',
    startedAt: isoDaysAgo(60 - (idx % 20)),
    expiresAt: isoDaysFromNow(idx === 9 ? -4 : idx % 5 === 3 ? 5 : 22 + (idx % 12)),
    autoRenew: cust.status === 'active' && idx % 4 !== 0,
    ownerId,
  }));

  const vouchers: Voucher[] = [
    { id: 'vch-01', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-7K2M-9P4Q', label: 'Exec Visitor Pass', durationHours: 24, dataLimitGb: 10, usedGb: 2.4, speedLimitMbps: 100, status: 'active', expiresAt: isoDaysFromNow(6), createdAt: isoDaysAgo(1), ownerId },
    { id: 'vch-02', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-4H9R-2T8V', label: 'Summit Speaker A', durationHours: 48, dataLimitGb: 25, usedGb: 6.1, speedLimitMbps: 150, status: 'active', expiresAt: isoDaysFromNow(2), createdAt: isoDaysAgo(2), ownerId },
    { id: 'vch-03', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-8D3F-5J1L', label: 'Lobby Day Pass', durationHours: 8, dataLimitGb: 5, usedGb: 0, speedLimitMbps: 50, status: 'unused', expiresAt: isoDaysFromNow(14), createdAt: isoDaysAgo(0), ownerId },
    { id: 'vch-04', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-9C6N-1W7X', label: 'Contractor Week', durationHours: 168, dataLimitGb: 40, usedGb: 11.8, speedLimitMbps: 80, status: 'active', expiresAt: isoDaysFromNow(5), createdAt: isoDaysAgo(2), ownerId },
    { id: 'vch-05', siteId: 'site-harbor', networkId: 'net-harbor-office', code: 'NXW-2B5G-6M8K', label: 'Harbor Vendor 1', durationHours: 12, dataLimitGb: 8, usedGb: 0, speedLimitMbps: 50, status: 'unused', expiresAt: isoDaysFromNow(10), createdAt: isoDaysAgo(1), ownerId },
    { id: 'vch-06', siteId: 'site-harbor', networkId: 'net-harbor-office', code: 'NXW-3Q7P-4Z2S', label: 'Client Demo Room', durationHours: 24, dataLimitGb: 15, usedGb: 14.9, speedLimitMbps: 100, status: 'suspended', expiresAt: isoDaysFromNow(1), createdAt: isoDaysAgo(3), ownerId },
    { id: 'vch-07', siteId: 'site-north', networkId: 'net-north-res', code: 'NXW-6V1T-8R4Y', label: 'Resident Guest 14B', durationHours: 72, dataLimitGb: 30, usedGb: 4.5, speedLimitMbps: 120, status: 'active', expiresAt: isoDaysFromNow(3), createdAt: isoDaysAgo(1), ownerId },
    { id: 'vch-08', siteId: 'site-north', networkId: 'net-north-res', code: 'NXW-5L2K-9N3D', label: 'Open House Event', durationHours: 6, dataLimitGb: 5, usedGb: 0, speedLimitMbps: 50, status: 'unused', expiresAt: isoDaysFromNow(20), createdAt: isoDaysAgo(0), ownerId },
    { id: 'vch-09', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-1M8J-7H4C', label: 'Design Workshop', durationHours: 12, dataLimitGb: 12, usedGb: 11.4, speedLimitMbps: 80, status: 'expired', expiresAt: isoDaysAgo(2), createdAt: isoDaysAgo(9), ownerId },
    { id: 'vch-10', siteId: 'site-hq', networkId: 'net-guest-hq', code: 'NXW-0P4W-3X9B', label: 'Board Press Access', durationHours: 24, dataLimitGb: 20, usedGb: 0, speedLimitMbps: 150, status: 'unused', expiresAt: isoDaysFromNow(30), createdAt: isoDaysAgo(0), ownerId },
  ];

  const payments: PaymentRecord[] = customers.slice(0, 12).map((cust, idx) => {
    const plan = plans.find((p) => p.id === cust.planId) ?? plans[0];
    const status: PaymentRecord['status'] = idx === 7 ? 'overdue' : idx === 9 ? 'pending' : idx === 11 ? 'pending' : 'paid';
    return {
      id: `pay-${String(idx + 1).padStart(2, '0')}`,
      customerId: cust.id,
      invoiceNumber: `INV-2026-${String(4100 + idx)}`,
      planName: plan.name,
      amountUsd: plan.priceUsd,
      status,
      method: idx % 3 === 0 ? 'ACH Transfer' : idx % 3 === 1 ? 'Visa ···· 4242' : 'Wire',
      issuedAt: isoDaysAgo(28 - idx * 2),
      paidAt: status === 'paid' ? isoDaysAgo(26 - idx * 2) : '',
      ownerId,
    };
  });

  const alerts: AlertItem[] = [
    { id: 'alt-01', siteId: 'site-harbor', severity: 'critical', category: 'Router Offline', title: 'HRB-GW-FAILOVER unreachable', message: 'Secondary failover gateway missed 14 consecutive heartbeats over uplink eth1.', source: 'HRB-GW-FAILOVER', acknowledged: false, createdAt: isoDaysAgo(0, 13), ownerId },
    { id: 'alt-02', siteId: 'site-hq', severity: 'critical', category: 'Unknown Device', title: 'Flagged host attempted VLAN traversal', message: 'Unrecognized Linux Host (AC:84:C6:10:B8:19) blocked on NEXWAVE-GUEST.', source: 'HQ-Conf-Center-AP03', acknowledged: false, createdAt: isoDaysAgo(0, 11), ownerId },
    { id: 'alt-03', siteId: 'site-harbor', severity: 'warning', category: 'High CPU', title: 'HRB-GW-01 CPU sustained at 78%', message: 'Packet inspection load elevated on Harbor Tech Plaza core gateway.', source: 'HRB-GW-01', acknowledged: false, createdAt: isoDaysAgo(0, 9), ownerId },
    { id: 'alt-04', siteId: 'site-hq', severity: 'warning', category: 'High Bandwidth', title: 'Mac Studio — Render 01 nearing daily quota', message: 'Reached 31.2 GB of transfer during peak office hours.', source: 'HQ-Eng-East-AP02', acknowledged: true, createdAt: isoDaysAgo(1, 16), ownerId },
    { id: 'alt-05', siteId: 'site-harbor', severity: 'warning', category: 'Access Point Degraded', title: 'HRB-Dock-AP02 signal noise spike', message: 'Channel 11 utilization exceeded 82% due to neighbor interference.', source: 'HRB-Dock-AP02', acknowledged: false, createdAt: isoDaysAgo(1, 10), ownerId },
    { id: 'alt-06', siteId: 'site-north', severity: 'info', category: 'New Device', title: 'New device joined NORTHGATE-FIBER', message: 'iPhone 16 — Nora P. authenticated via WPA3-Personal.', source: 'NGT-PoolDeck-AP02', acknowledged: true, createdAt: isoDaysAgo(2, 14), ownerId },
    { id: 'alt-07', siteId: 'site-hq', severity: 'info', category: 'Voucher', title: 'Batch voucher redemption recorded', message: 'NXW-7K2M-9P4Q activated at Metro HQ Lobby.', source: 'Guest Portal', acknowledged: true, createdAt: isoDaysAgo(2, 9), ownerId },
    { id: 'alt-08', siteId: 'site-harbor', severity: 'critical', category: 'Outage', title: 'Brief WAN failover event (42s)', message: 'Primary ISP interface flapped and recovered on HRB-GW-01.', source: 'HRB-GW-01', acknowledged: true, createdAt: isoDaysAgo(4, 3), ownerId },
  ];

  const notifications: NotificationItem[] = [
    { id: 'ntf-01', severity: 'critical', title: 'Failover router HRB-GW-FAILOVER offline', body: 'Check power and SFP uplink at Harbor Tech Plaza rack B.', read: false, createdAt: isoDaysAgo(0, 13), ownerId },
    { id: 'ntf-02', severity: 'critical', title: 'Flagged device blocked on NEXWAVE-GUEST', body: 'Unrecognized Linux Host placed in quarantine automatically.', read: false, createdAt: isoDaysAgo(0, 11), ownerId },
    { id: 'ntf-03', severity: 'warning', title: 'Elevated CPU load on HRB-GW-01', body: 'CPU utilization averaged 78% over the past 30 minutes.', read: false, createdAt: isoDaysAgo(0, 9), ownerId },
    { id: 'ntf-04', severity: 'warning', title: '3 customer subscriptions expiring within 7 days', body: 'Review auto-renewal status in Subscriptions.', read: true, createdAt: isoDaysAgo(1, 12), ownerId },
    { id: 'ntf-05', severity: 'warning', title: 'Invoice INV-2026-4107 is overdue', body: 'Julian Reyes ($119.00) pending payment follow-up.', read: true, createdAt: isoDaysAgo(2, 8), ownerId },
    { id: 'ntf-06', severity: 'info', title: 'Monthly analytics snapshot ready', body: 'Export PDF or CSV report from Analytics.', read: true, createdAt: isoDaysAgo(3, 7), ownerId },
    { id: 'ntf-07', severity: 'info', title: 'Firmware check completed (Simulated)', body: 'All online demo routers report current firmware baselines.', read: true, createdAt: isoDaysAgo(4, 15), ownerId },
    { id: 'ntf-08', severity: 'info', title: 'Workspace initialized with demo data', body: 'Hardware calls use the active Simulation Provider.', read: true, createdAt: isoDaysAgo(5, 10), ownerId },
  ];

  const auditLogs: AuditLogEntry[] = [
    { id: 'aud-01', actorEmail, actorRole: 'SUPER_ADMIN', action: 'client.block', entityType: 'Client', entityName: 'Unrecognized Linux Host', details: 'Blocked MAC AC:84:C6:10:B8:19 after VLAN probe alert.', createdAt: isoDaysAgo(0, 11), ownerId },
    { id: 'aud-02', actorEmail, actorRole: 'ADMIN', action: 'voucher.create', entityType: 'Voucher', entityName: 'NXW-8D3F-5J1L', details: 'Issued 8h / 5GB Lobby Day Pass.', createdAt: isoDaysAgo(0, 10), ownerId },
    { id: 'aud-03', actorEmail, actorRole: 'ADMIN', action: 'bandwidth.update', entityType: 'Client', entityName: 'Mac Studio — Render 01', details: 'Adjusted limit to 800/400 Mbps (High priority).', createdAt: isoDaysAgo(1, 15), ownerId },
    { id: 'aud-04', actorEmail, actorRole: 'SUPER_ADMIN', action: 'network.update', entityType: 'Network', entityName: 'NEXWAVE-CORP', details: 'Verified WPA2-Enterprise RADIUS configuration.', createdAt: isoDaysAgo(1, 11), ownerId },
    { id: 'aud-05', actorEmail, actorRole: 'OPERATOR', action: 'client.pause', entityType: 'Client', entityName: 'iPhone 15 — Visitor 14', details: 'Paused guest internet session pending check.', createdAt: isoDaysAgo(2, 13), ownerId },
    { id: 'aud-06', actorEmail, actorRole: 'ADMIN', action: 'subscription.suspend', entityType: 'Customer', entityName: 'Julian Reyes', details: 'Suspended due to overdue invoice INV-2026-4107.', createdAt: isoDaysAgo(2, 9), ownerId },
    { id: 'aud-07', actorEmail, actorRole: 'SUPER_ADMIN', action: 'provider.select', entityType: 'Integration', entityName: 'NEXWAVE Simulation Provider', details: 'Demo telemetry stream active.', createdAt: isoDaysAgo(3, 14), ownerId },
    { id: 'aud-08', actorEmail, actorRole: 'ADMIN', action: 'router.test', entityType: 'Router', entityName: 'HQ-GW-CORE-01', details: 'Simulated connectivity check passed (2ms RTT).', createdAt: isoDaysAgo(3, 11), ownerId },
  ];

  const integrations: IntegrationConfig[] = [
    {
      id: 'int-demo',
      providerType: 'demo',
      displayName: 'NEXWAVE Simulation Provider',
      status: 'active',
      endpointHost: 'local://telemetry-sim',
      lastCheckedAt: new Date().toISOString(),
      notes: 'Active provider powering simulated metrics, client actions, and connectivity checks.',
      ownerId,
    },
    {
      id: 'int-mikrotik',
      providerType: 'mikrotik',
      displayName: 'MikroTik RouterOS REST API',
      status: 'not_configured',
      endpointHost: 'https://router.example.internal/rest',
      lastCheckedAt: '',
      notes: 'Adapter ready. Configure server-side credentials via environment secrets to enable live RouterOS calls.',
      ownerId,
    },
    {
      id: 'int-omada',
      providerType: 'omada',
      displayName: 'TP-Link Omada SDN Controller',
      status: 'not_configured',
      endpointHost: 'https://omada.example.internal:8043',
      lastCheckedAt: '',
      notes: 'Adapter ready. Supports OpenAPI v1 site telemetry, AP health, and client blocking once connected.',
      ownerId,
    },
    {
      id: 'int-unifi',
      providerType: 'unifi',
      displayName: 'Ubiquiti UniFi Network API',
      status: 'not_configured',
      endpointHost: 'https://unifi.example.internal/proxy/network/api',
      lastCheckedAt: '',
      notes: 'Adapter ready. Supports SSID updates, guest authorization, and DPI stats with server-side API key.',
      ownerId,
    },
  ];

  const telemetryHistory: TelemetryRecord[] = Array.from({ length: 30 }, (_, i) => {
    const daysAgo = 29 - i;
    const wave = Math.sin(i * 0.45) * 42 + Math.cos(i * 0.25) * 28;
    const weekendDip = (daysAgo % 7 === 0 || daysAgo % 7 === 6) ? -65 : 0;
    const downloadGb = Math.max(120, Math.round(410 + wave + weekendDip));
    const uploadGb = Math.max(38, Math.round(downloadGb * 0.34 + (i % 5) * 6));
    return {
      id: `tel-${dateKeyDaysAgo(daysAgo)}`,
      date: dateKeyDaysAgo(daysAgo),
      siteId: 'all',
      downloadGb,
      uploadGb,
      avgClients: Math.max(18, Math.round(25 + Math.sin(i * 0.5) * 4)),
      uptimePercent: daysAgo === 4 ? 99.41 : daysAgo === 12 ? 99.78 : Number((99.88 + (i % 3) * 0.04).toFixed(2)),
      outages: daysAgo === 4 ? 1 : 0,
      ownerId,
    };
  });

  return {
    workspace,
    sites,
    networks,
    routers,
    accessPoints,
    clients,
    customers,
    plans,
    subscriptions,
    vouchers,
    payments,
    alerts,
    notifications,
    auditLogs,
    integrations,
    telemetryHistory,
  };
}
