export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'OPERATOR';

export type ProviderType = 'demo' | 'mikrotik' | 'omada' | 'unifi';
export type HealthStatus = 'online' | 'degraded' | 'offline';
export type SecurityMode = 'WPA3-Personal' | 'WPA2/WPA3-Mixed' | 'WPA2-Enterprise' | 'Open-Portal';
export type FrequencyBand = 'Dual-Band' | '2.4 GHz' | '5 GHz' | '6 GHz Tri-Band';
export type DeviceType = 'phone' | 'laptop' | 'tablet' | 'tv' | 'iot';
export type ClientStatus = 'connected' | 'paused' | 'blocked' | 'disconnected';
export type TrustLevel = 'trusted' | 'unknown' | 'flagged';
export type PriorityLevel = 'high' | 'normal' | 'low';
export type SeverityLevel = 'critical' | 'warning' | 'info';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoUrl?: string;
  role: UserRole;
  activeDemoRole: UserRole;
  workspaceId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkspaceConfig {
  id: string;
  name: string;
  ownerId: string;
  demoSeeded: boolean;
  guestPortalTitle: string;
  guestPortalTerms: string;
  guestPortalSessionMinutes: number;
  guestPortalEnabled: boolean;
  notifyCritical: boolean;
  notifyWarning: boolean;
  notifyNewDevice: boolean;
  notifyHighBandwidth: boolean;
  updatedAt?: string;
}

export interface Site {
  id: string;
  name: string;
  city: string;
  address?: string;
  timezone?: string;
  status: HealthStatus;
  ownerId: string;
  createdAt?: string;
}

export interface WifiNetwork {
  id: string;
  siteId: string;
  name: string;
  ssid: string;
  securityMode: SecurityMode;
  passphraseHint?: string;
  band: FrequencyBand;
  vlanId?: number;
  downloadLimitMbps?: number;
  uploadLimitMbps?: number;
  isGuest?: boolean;
  enabled: boolean;
  ownerId: string;
  createdAt?: string;
}

export interface RouterDevice {
  id: string;
  siteId: string;
  name: string;
  manufacturer: string;
  model: string;
  ipAddress: string;
  macAddress: string;
  firmware?: string;
  providerType?: ProviderType;
  status: HealthStatus;
  uptimeSeconds?: number;
  cpuPercent?: number;
  memoryPercent?: number;
  downloadMbps?: number;
  uploadMbps?: number;
  ownerId: string;
  createdAt?: string;
}

export interface AccessPoint {
  id: string;
  siteId: string;
  routerId: string;
  name: string;
  model?: string;
  ipAddress?: string;
  macAddress?: string;
  channel?: string;
  status: HealthStatus;
  clientsCount?: number;
  ownerId: string;
}

export interface ConnectedClient {
  id: string;
  siteId: string;
  networkId: string;
  accessPointId: string;
  name: string;
  deviceType: DeviceType;
  vendor?: string;
  macAddress: string;
  ipAddress?: string;
  status: ClientStatus;
  trustLevel: TrustLevel;
  signalDbm?: number;
  connectedSeconds?: number;
  downloadMb?: number;
  uploadMb?: number;
  downloadLimitMbps?: number;
  uploadLimitMbps?: number;
  dailyQuotaGb?: number;
  priority?: PriorityLevel;
  lastActivity?: string;
  ownerId: string;
}

export interface Customer {
  id: string;
  siteId: string;
  networkId?: string;
  planId?: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  status: 'active' | 'suspended' | 'pending';
  monthlyUsageGb?: number;
  registeredAt?: string;
  ownerId: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  targetAudience?: string;
  downloadMbps: number;
  uploadMbps: number;
  monthlyQuotaGb?: number;
  durationDays?: number;
  priceUsd: number;
  active?: boolean;
  ownerId: string;
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  status: 'active' | 'expiring' | 'suspended' | 'expired';
  startedAt?: string;
  expiresAt: string;
  autoRenew?: boolean;
  ownerId: string;
}

export interface Voucher {
  id: string;
  siteId?: string;
  networkId?: string;
  code: string;
  label?: string;
  durationHours: number;
  dataLimitGb: number;
  usedGb?: number;
  speedLimitMbps?: number;
  status: 'active' | 'unused' | 'suspended' | 'expired';
  expiresAt: string;
  createdAt?: string;
  ownerId: string;
}

export interface PaymentRecord {
  id: string;
  customerId: string;
  invoiceNumber: string;
  planName?: string;
  amountUsd: number;
  status: 'paid' | 'pending' | 'overdue';
  method?: string;
  issuedAt: string;
  paidAt?: string;
  ownerId: string;
}

export interface AlertItem {
  id: string;
  siteId?: string;
  severity: SeverityLevel;
  category?: string;
  title: string;
  message?: string;
  source?: string;
  acknowledged: boolean;
  createdAt: string;
  ownerId: string;
}

export interface NotificationItem {
  id: string;
  severity: SeverityLevel;
  title: string;
  body?: string;
  read: boolean;
  createdAt: string;
  ownerId: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityName?: string;
  details?: string;
  createdAt: string;
  ownerId: string;
}

export interface IntegrationConfig {
  id: string;
  providerType: ProviderType;
  displayName: string;
  status: 'active' | 'not_configured' | 'error';
  endpointHost?: string;
  lastCheckedAt?: string;
  notes?: string;
  ownerId: string;
}

export interface TelemetryRecord {
  id: string;
  date: string;
  siteId?: string;
  downloadGb: number;
  uploadGb: number;
  avgClients: number;
  uptimePercent: number;
  outages?: number;
  ownerId: string;
}

export interface LiveTelemetryTick {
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

export interface RolePermissions {
  canManageNetworks: boolean;
  canManageRouters: boolean;
  canControlClients: boolean;
  canManageBandwidth: boolean;
  canManageCustomers: boolean;
  canManagePlans: boolean;
  canManageBilling: boolean;
  canManageVouchers: boolean;
  canManageSecurity: boolean;
  canManageSettings: boolean;
  canDeleteDestructive: boolean;
  canExportReports: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  SUPER_ADMIN: {
    canManageNetworks: true,
    canManageRouters: true,
    canControlClients: true,
    canManageBandwidth: true,
    canManageCustomers: true,
    canManagePlans: true,
    canManageBilling: true,
    canManageVouchers: true,
    canManageSecurity: true,
    canManageSettings: true,
    canDeleteDestructive: true,
    canExportReports: true,
  },
  ADMIN: {
    canManageNetworks: true,
    canManageRouters: true,
    canControlClients: true,
    canManageBandwidth: true,
    canManageCustomers: true,
    canManagePlans: false,
    canManageBilling: true,
    canManageVouchers: true,
    canManageSecurity: true,
    canManageSettings: false,
    canDeleteDestructive: false,
    canExportReports: true,
  },
  OPERATOR: {
    canManageNetworks: false,
    canManageRouters: false,
    canControlClients: true,
    canManageBandwidth: false,
    canManageCustomers: false,
    canManagePlans: false,
    canManageBilling: false,
    canManageVouchers: true,
    canManageSecurity: false,
    canManageSettings: false,
    canDeleteDestructive: false,
    canExportReports: true,
  },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  OPERATOR: 'Operator',
};
