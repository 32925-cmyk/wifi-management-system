import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { buildSeedBundle } from '../data/seedData.ts';
import { slugId } from '../lib/format.ts';
import { useAuth } from './AuthContext.tsx';
import { ToastContainer, type ToastMessage } from '../components/ui/Primitives.tsx';
import type {
  AccessPoint,
  AlertItem,
  AuditLogEntry,
  ConnectedClient,
  Customer,
  IntegrationConfig,
  LiveTelemetryTick,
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

interface DataContextValue {
  loading: boolean;
  needsSeed: boolean;
  seeding: boolean;
  selectedSiteId: string;
  setSelectedSiteId: (id: string) => void;
  wsConnected: boolean;
  liveTelemetry: LiveTelemetryTick[];
  workspace: WorkspaceConfig | null;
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
  toast: (title: string, tone?: ToastMessage['tone']) => void;
  initializeDemoWorkspace: () => Promise<void>;
  refreshAll: () => Promise<void>;
  // CRUD mutations
  saveNetwork: (network: Omit<WifiNetwork, 'ownerId'>) => Promise<void>;
  deleteNetwork: (id: string, name: string) => Promise<void>;
  saveRouter: (router: Omit<RouterDevice, 'ownerId'>) => Promise<void>;
  deleteRouter: (id: string, name: string) => Promise<void>;
  updateClient: (id: string, patch: Partial<ConnectedClient>, auditAction: string, details: string) => Promise<void>;
  saveCustomer: (customer: Omit<Customer, 'ownerId'>) => Promise<void>;
  deleteCustomer: (id: string, name: string) => Promise<void>;
  savePlan: (plan: Omit<SubscriptionPlan, 'ownerId'>) => Promise<void>;
  deletePlan: (id: string, name: string) => Promise<void>;
  updateSubscription: (id: string, patch: Partial<Subscription>, auditAction: string, details: string) => Promise<void>;
  createVoucher: (voucher: Omit<Voucher, 'ownerId'>) => Promise<void>;
  updateVoucher: (id: string, patch: Partial<Voucher>, auditAction: string) => Promise<void>;
  deleteVoucher: (id: string, code: string) => Promise<void>;
  savePayment: (payment: Omit<PaymentRecord, 'ownerId'>) => Promise<void>;
  acknowledgeAlert: (id: string, title: string) => Promise<void>;
  markNotificationRead: (id: string, read?: boolean) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateWorkspace: (patch: Partial<WorkspaceConfig>) => Promise<void>;
  updateIntegration: (id: string, patch: Partial<IntegrationConfig>) => Promise<void>;
  saveSite: (site: Omit<Site, 'ownerId'>) => Promise<void>;
  logAudit: (action: string, entityType: string, entityName: string, details: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out = {} as Record<string, unknown>;
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) out[key] = val;
  }
  return out as T;
}

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, profile, isDemoPreview, activeRole, workspaceId } = useAuth();
  const [loading, setLoading] = useState(true);
  const [needsSeed, setNeedsSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [selectedSiteId, setSelectedSiteId] = useState('all');
  const [wsConnected, setWsConnected] = useState(false);
  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetryTick[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [workspace, setWorkspace] = useState<WorkspaceConfig | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [networks, setNetworks] = useState<WifiNetwork[]>([]);
  const [routers, setRouters] = useState<RouterDevice[]>([]);
  const [accessPoints, setAccessPoints] = useState<AccessPoint[]>([]);
  const [clients, setClients] = useState<ConnectedClient[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>([]);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryRecord[]>([]);

  const toast = useCallback((title: string, tone: ToastMessage['tone'] = 'success') => {
    const id = slugId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, tone, title }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyBundle = useCallback((bundle: ReturnType<typeof buildSeedBundle>) => {
    setWorkspace(bundle.workspace);
    setSites(bundle.sites);
    setNetworks(bundle.networks);
    setRouters(bundle.routers);
    setAccessPoints(bundle.accessPoints);
    setClients(bundle.clients);
    setCustomers(bundle.customers);
    setPlans(bundle.plans);
    setSubscriptions(bundle.subscriptions);
    setVouchers(bundle.vouchers);
    setPayments(bundle.payments);
    setAlerts(bundle.alerts);
    setNotifications(bundle.notifications);
    setAuditLogs(bundle.auditLogs);
    setIntegrations(bundle.integrations);
    setTelemetryHistory(bundle.telemetryHistory);
    setNeedsSeed(false);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!authReady) return;
    if (isDemoPreview) {
      applyBundle(buildSeedBundle('demo-preview-user', profile?.email || 'ops.preview@nexwave.internal'));
      setLoading(false);
      return;
    }
    if (!firebaseUser || !workspaceId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const wsRef = doc(db, 'workspaces', workspaceId);
      const wsSnap = await getDoc(wsRef);
      if (!wsSnap.exists() || !(wsSnap.data() as WorkspaceConfig).demoSeeded) {
        setNeedsSeed(true);
        setLoading(false);
        return;
      }

      setWorkspace(wsSnap.data() as WorkspaceConfig);
      const fetchSub = async <T,>(sub: string): Promise<T[]> => {
        const snap = await getDocs(collection(db, 'workspaces', workspaceId, sub));
        // Keep bounded read helper explicit
        void limit;
        return snap.docs.map((d) => d.data() as T);
      };

      const [
        sitesRows,
        netRows,
        rtrRows,
        apRows,
        cliRows,
        custRows,
        planRows,
        subRows,
        vchRows,
        payRows,
        altRows,
        ntfRows,
        audRows,
        intRows,
        telRows,
      ] = await Promise.all([
        fetchSub<Site>('sites'),
        fetchSub<WifiNetwork>('networks'),
        fetchSub<RouterDevice>('routers'),
        fetchSub<AccessPoint>('accessPoints'),
        fetchSub<ConnectedClient>('clients'),
        fetchSub<Customer>('customers'),
        fetchSub<SubscriptionPlan>('plans'),
        fetchSub<Subscription>('subscriptions'),
        fetchSub<Voucher>('vouchers'),
        fetchSub<PaymentRecord>('payments'),
        fetchSub<AlertItem>('alerts'),
        fetchSub<NotificationItem>('notifications'),
        fetchSub<AuditLogEntry>('auditLogs'),
        fetchSub<IntegrationConfig>('integrations'),
        fetchSub<TelemetryRecord>('telemetryHistory'),
      ]);

      setSites(sitesRows);
      setNetworks(netRows);
      setRouters(rtrRows);
      setAccessPoints(apRows);
      setClients(cliRows);
      setCustomers(custRows);
      setPlans(planRows);
      setSubscriptions(subRows);
      setVouchers(vchRows);
      setPayments(payRows);
      setAlerts(altRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setNotifications(ntfRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setAuditLogs(audRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      setIntegrations(intRows);
      setTelemetryHistory(telRows.sort((a, b) => a.date.localeCompare(b.date)));
      setNeedsSeed(false);
    } catch (error) {
      toast('Unable to load workspace records from database.', 'error');
      try {
        handleFirestoreError(error, OperationType.LIST, `workspaces/${workspaceId}`);
      } catch {
        // structured log emitted
      }
    } finally {
      setLoading(false);
    }
  }, [applyBundle, authReady, firebaseUser, isDemoPreview, profile?.email, toast, workspaceId]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Real-time WebSocket stream with auto-reconnect and idempotent updates
  const reconnectTimerRef = useRef<number | null>(null);
  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let attempt = 0;

    // Seed initial snapshot quickly over HTTP as immediate baseline
    fetch('/api/telemetry/snapshot')
      .then((res) => res.json())
      .then((data: { points?: LiveTelemetryTick[] }) => {
        if (active && Array.isArray(data.points) && data.points.length > 0) {
          setLiveTelemetry(data.points);
        }
      })
      .catch(() => {
        // fallback handled by WebSocket
      });

    const connect = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      socket = new WebSocket(url);

      socket.onopen = () => {
        if (!active) return;
        attempt = 0;
        setWsConnected(true);
      };

      socket.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            points?: LiveTelemetryTick[];
            tick?: LiveTelemetryTick;
          };
          if (msg.type === 'telemetry:init' && Array.isArray(msg.points)) {
            setLiveTelemetry(msg.points);
          } else if (msg.type === 'telemetry:tick' && msg.tick) {
            const incomingTick = msg.tick;
            setLiveTelemetry((prev) => {
              // Idempotent check by timestamp
              if (prev.some((p) => p.timestamp === incomingTick.timestamp)) return prev;
              return [...prev.slice(-23), incomingTick];
            });
          }
        } catch {
          // ignore malformed frames
        }
      };

      socket.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        attempt += 1;
        const delay = Math.min(15000, 1500 * attempt);
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };

      socket.onerror = () => {
        socket?.close();
      };
    };

    connect();
    return () => {
      active = false;
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
      socket?.close();
    };
  }, []);

  const initializeDemoWorkspace = useCallback(async () => {
    if (!workspaceId) return;
    setSeeding(true);
    try {
      const bundle = buildSeedBundle(workspaceId, profile?.email || 'admin@nexwave.app');
      if (firebaseUser && !isDemoPreview) {
        const batch = writeBatch(db);
        batch.set(doc(db, 'workspaces', workspaceId), stripUndefined({ ...bundle.workspace }));

        const pushAll = <T extends { id: string }>(sub: string, rows: T[]) => {
          for (const row of rows) {
            batch.set(
              doc(db, 'workspaces', workspaceId, sub, row.id),
              stripUndefined({ ...(row as unknown as Record<string, unknown>) }),
            );
          }
        };

        pushAll('sites', bundle.sites);
        pushAll('networks', bundle.networks);
        pushAll('routers', bundle.routers);
        pushAll('accessPoints', bundle.accessPoints);
        pushAll('clients', bundle.clients);
        pushAll('customers', bundle.customers);
        pushAll('plans', bundle.plans);
        pushAll('subscriptions', bundle.subscriptions);
        pushAll('vouchers', bundle.vouchers);
        pushAll('payments', bundle.payments);
        pushAll('alerts', bundle.alerts);
        pushAll('notifications', bundle.notifications);
        pushAll('auditLogs', bundle.auditLogs);
        pushAll('integrations', bundle.integrations);
        pushAll('telemetryHistory', bundle.telemetryHistory);

        await batch.commit();
      }
      applyBundle(bundle);
      toast('Demo workspace initialized with persistent sample data.');
    } catch (error) {
      toast('Failed to initialize workspace records.', 'error');
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}`);
    } finally {
      setSeeding(false);
    }
  }, [applyBundle, firebaseUser, isDemoPreview, profile?.email, toast, workspaceId]);

  const logAudit = useCallback(
    async (action: string, entityType: string, entityName: string, details: string) => {
      if (!workspaceId) return;
      const entry: AuditLogEntry = {
        id: slugId('aud'),
        actorEmail: profile?.email || 'ops@nexwave.app',
        actorRole: activeRole,
        action,
        entityType,
        entityName,
        details: details.slice(0, 390),
        createdAt: new Date().toISOString(),
        ownerId: workspaceId,
      };
      setAuditLogs((prev) => [entry, ...prev]);
      if (firebaseUser && !isDemoPreview) {
        try {
          await setDoc(doc(db, 'workspaces', workspaceId, 'auditLogs', entry.id), stripUndefined({ ...entry }));
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/auditLogs/${entry.id}`);
        }
      }
    },
    [activeRole, firebaseUser, isDemoPreview, profile?.email, workspaceId],
  );

  const persistSet = useCallback(
    async <T extends { id: string }>(sub: string, record: T) => {
      if (!workspaceId || !firebaseUser || isDemoPreview) return;
      const path = `workspaces/${workspaceId}/${sub}/${record.id}`;
      try {
        await setDoc(
          doc(db, 'workspaces', workspaceId, sub, record.id),
          stripUndefined({ ...(record as unknown as Record<string, unknown>) }),
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [firebaseUser, isDemoPreview, workspaceId],
  );

  const persistUpdate = useCallback(
    async (sub: string, id: string, patch: Record<string, unknown>) => {
      if (!workspaceId || !firebaseUser || isDemoPreview) return;
      const path = `workspaces/${workspaceId}/${sub}/${id}`;
      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, sub, id), stripUndefined(patch));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser, isDemoPreview, workspaceId],
  );

  const persistDelete = useCallback(
    async (sub: string, id: string) => {
      if (!workspaceId || !firebaseUser || isDemoPreview) return;
      const path = `workspaces/${workspaceId}/${sub}/${id}`;
      try {
        await deleteDoc(doc(db, 'workspaces', workspaceId, sub, id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [firebaseUser, isDemoPreview, workspaceId],
  );

  const saveNetwork = useCallback(
    async (network: Omit<WifiNetwork, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: WifiNetwork = { ...network, ownerId: workspaceId };
      const isEdit = networks.some((n) => n.id === full.id);
      setNetworks((prev) => (isEdit ? prev.map((n) => (n.id === full.id ? full : n)) : [full, ...prev]));
      await persistSet('networks', full);
      await logAudit(isEdit ? 'network.update' : 'network.create', 'Network', full.ssid, `${full.name} (${full.securityMode}, ${full.band})`);
      toast(isEdit ? `Updated SSID ${full.ssid}` : `Created SSID ${full.ssid}`);
    },
    [logAudit, networks, persistSet, toast, workspaceId],
  );

  const deleteNetwork = useCallback(
    async (id: string, name: string) => {
      setNetworks((prev) => prev.filter((n) => n.id !== id));
      await persistDelete('networks', id);
      await logAudit('network.delete', 'Network', name, `Deleted WiFi network ${name}`);
      toast(`Deleted network ${name}`);
    },
    [logAudit, persistDelete, toast],
  );

  const saveRouter = useCallback(
    async (router: Omit<RouterDevice, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: RouterDevice = { ...router, ownerId: workspaceId };
      const isEdit = routers.some((r) => r.id === full.id);
      setRouters((prev) => (isEdit ? prev.map((r) => (r.id === full.id ? full : r)) : [full, ...prev]));
      await persistSet('routers', full);
      await logAudit(isEdit ? 'router.update' : 'router.create', 'Router', full.name, `${full.manufacturer} ${full.model} at ${full.ipAddress}`);
      toast(isEdit ? `Updated router ${full.name}` : `Added router ${full.name}`);
    },
    [logAudit, persistSet, routers, toast, workspaceId],
  );

  const deleteRouter = useCallback(
    async (id: string, name: string) => {
      setRouters((prev) => prev.filter((r) => r.id !== id));
      await persistDelete('routers', id);
      await logAudit('router.delete', 'Router', name, `Removed router ${name}`);
      toast(`Deleted router ${name}`);
    },
    [logAudit, persistDelete, toast],
  );

  const updateClient = useCallback(
    async (id: string, patch: Partial<ConnectedClient>, auditAction: string, details: string) => {
      const target = clients.find((c) => c.id === id);
      if (!target) return;
      const nextPatch = { ...patch, lastActivity: new Date().toISOString() };
      setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...nextPatch } : c)));
      await persistUpdate('clients', id, nextPatch);
      await logAudit(auditAction, 'Client', patch.name || target.name, details);
      toast(details);
    },
    [clients, logAudit, persistUpdate, toast],
  );

  const saveCustomer = useCallback(
    async (customer: Omit<Customer, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: Customer = { ...customer, ownerId: workspaceId };
      const isEdit = customers.some((c) => c.id === full.id);
      setCustomers((prev) => (isEdit ? prev.map((c) => (c.id === full.id ? full : c)) : [full, ...prev]));
      await persistSet('customers', full);
      await logAudit(isEdit ? 'customer.update' : 'customer.create', 'Customer', full.fullName, `${full.email} (${full.status})`);
      toast(isEdit ? `Updated ${full.fullName}` : `Added customer ${full.fullName}`);
    },
    [customers, logAudit, persistSet, toast, workspaceId],
  );

  const deleteCustomer = useCallback(
    async (id: string, name: string) => {
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      await persistDelete('customers', id);
      await logAudit('customer.delete', 'Customer', name, `Removed customer account ${name}`);
      toast(`Deleted customer ${name}`);
    },
    [logAudit, persistDelete, toast],
  );

  const savePlan = useCallback(
    async (plan: Omit<SubscriptionPlan, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: SubscriptionPlan = { ...plan, ownerId: workspaceId };
      const isEdit = plans.some((p) => p.id === full.id);
      setPlans((prev) => (isEdit ? prev.map((p) => (p.id === full.id ? full : p)) : [...prev, full]));
      await persistSet('plans', full);
      await logAudit(isEdit ? 'plan.update' : 'plan.create', 'Plan', full.name, `${full.downloadMbps}/${full.uploadMbps} Mbps at $${full.priceUsd}`);
      toast(isEdit ? `Updated plan ${full.name}` : `Created plan ${full.name}`);
    },
    [logAudit, persistSet, plans, toast, workspaceId],
  );

  const deletePlan = useCallback(
    async (id: string, name: string) => {
      setPlans((prev) => prev.filter((p) => p.id !== id));
      await persistDelete('plans', id);
      await logAudit('plan.delete', 'Plan', name, `Deleted subscription plan ${name}`);
      toast(`Deleted plan ${name}`);
    },
    [logAudit, persistDelete, toast],
  );

  const updateSubscription = useCallback(
    async (id: string, patch: Partial<Subscription>, auditAction: string, details: string) => {
      setSubscriptions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
      await persistUpdate('subscriptions', id, patch);
      await logAudit(auditAction, 'Subscription', id, details);
      toast(details);
    },
    [logAudit, persistUpdate, toast],
  );

  const createVoucher = useCallback(
    async (voucher: Omit<Voucher, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: Voucher = { ...voucher, ownerId: workspaceId };
      setVouchers((prev) => [full, ...prev]);
      await persistSet('vouchers', full);
      await logAudit('voucher.create', 'Voucher', full.code, `Generated ${full.durationHours}h / ${full.dataLimitGb}GB voucher.`);
      toast(`Generated voucher ${full.code}`);
    },
    [logAudit, persistSet, toast, workspaceId],
  );

  const updateVoucher = useCallback(
    async (id: string, patch: Partial<Voucher>, auditAction: string) => {
      const target = vouchers.find((v) => v.id === id);
      if (!target) return;
      setVouchers((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
      await persistUpdate('vouchers', id, patch);
      await logAudit(auditAction, 'Voucher', target.code, `Status updated to ${patch.status || target.status}.`);
      toast(`Voucher ${target.code} updated`);
    },
    [logAudit, persistUpdate, toast, vouchers],
  );

  const deleteVoucher = useCallback(
    async (id: string, code: string) => {
      setVouchers((prev) => prev.filter((v) => v.id !== id));
      await persistDelete('vouchers', id);
      await logAudit('voucher.delete', 'Voucher', code, `Revoked and deleted voucher ${code}`);
      toast(`Deleted voucher ${code}`);
    },
    [logAudit, persistDelete, toast],
  );

  const savePayment = useCallback(
    async (payment: Omit<PaymentRecord, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: PaymentRecord = { ...payment, ownerId: workspaceId };
      const isEdit = payments.some((p) => p.id === full.id);
      setPayments((prev) => (isEdit ? prev.map((p) => (p.id === full.id ? full : p)) : [full, ...prev]));
      await persistSet('payments', full);
      await logAudit(isEdit ? 'payment.update' : 'payment.create', 'Payment', full.invoiceNumber, `${full.status} — $${full.amountUsd}`);
      toast(isEdit ? `Invoice ${full.invoiceNumber} updated` : `Invoice ${full.invoiceNumber} recorded`);
    },
    [logAudit, payments, persistSet, toast, workspaceId],
  );

  const acknowledgeAlert = useCallback(
    async (id: string, title: string) => {
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
      await persistUpdate('alerts', id, { acknowledged: true });
      await logAudit('alert.acknowledge', 'Alert', title, 'Marked alert acknowledged.');
      toast('Alert acknowledged');
    },
    [logAudit, persistUpdate, toast],
  );

  const markNotificationRead = useCallback(
    async (id: string, read = true) => {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read } : n)));
      await persistUpdate('notifications', id, { read });
    },
    [persistUpdate],
  );

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await Promise.all(unread.map((n) => persistUpdate('notifications', n.id, { read: true })));
    toast('All notifications marked read');
  }, [notifications, persistUpdate, toast]);

  const updateWorkspace = useCallback(
    async (patch: Partial<WorkspaceConfig>) => {
      if (!workspaceId || !workspace) return;
      const next = { ...workspace, ...patch, updatedAt: new Date().toISOString() };
      setWorkspace(next);
      if (firebaseUser && !isDemoPreview) {
        try {
          await updateDoc(doc(db, 'workspaces', workspaceId), stripUndefined({ ...patch, updatedAt: next.updatedAt }));
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `workspaces/${workspaceId}`);
        }
      }
      await logAudit('workspace.update', 'Settings', workspace.name, 'Updated workspace preferences.');
      toast('Settings saved');
    },
    [firebaseUser, isDemoPreview, logAudit, persistUpdate, toast, workspace, workspaceId],
  );

  const updateIntegration = useCallback(
    async (id: string, patch: Partial<IntegrationConfig>) => {
      setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
      await persistUpdate('integrations', id, patch);
      await logAudit('integration.update', 'Integration', id, 'Updated adapter metadata.');
      toast('Integration settings saved');
    },
    [logAudit, persistUpdate, toast],
  );

  const saveSite = useCallback(
    async (site: Omit<Site, 'ownerId'>) => {
      if (!workspaceId) return;
      const full: Site = { ...site, ownerId: workspaceId };
      const isEdit = sites.some((s) => s.id === full.id);
      setSites((prev) => (isEdit ? prev.map((s) => (s.id === full.id ? full : s)) : [...prev, full]));
      await persistSet('sites', full);
      await logAudit(isEdit ? 'site.update' : 'site.create', 'Site', full.name, `${full.city}`);
      toast(isEdit ? `Updated site ${full.name}` : `Created site ${full.name}`);
    },
    [logAudit, persistSet, sites, toast, workspaceId],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      loading,
      needsSeed,
      seeding,
      selectedSiteId,
      setSelectedSiteId,
      wsConnected,
      liveTelemetry,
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
      toast,
      initializeDemoWorkspace,
      refreshAll: loadWorkspaceData,
      saveNetwork,
      deleteNetwork,
      saveRouter,
      deleteRouter,
      updateClient,
      saveCustomer,
      deleteCustomer,
      savePlan,
      deletePlan,
      updateSubscription,
      createVoucher,
      updateVoucher,
      deleteVoucher,
      savePayment,
      acknowledgeAlert,
      markNotificationRead,
      markAllNotificationsRead,
      updateWorkspace,
      updateIntegration,
      saveSite,
      logAudit,
    }),
    [
      loading,
      needsSeed,
      seeding,
      selectedSiteId,
      wsConnected,
      liveTelemetry,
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
      toast,
      initializeDemoWorkspace,
      loadWorkspaceData,
      saveNetwork,
      deleteNetwork,
      saveRouter,
      deleteRouter,
      updateClient,
      saveCustomer,
      deleteCustomer,
      savePlan,
      deletePlan,
      updateSubscription,
      createVoucher,
      updateVoucher,
      deleteVoucher,
      savePayment,
      acknowledgeAlert,
      markNotificationRead,
      markAllNotificationsRead,
      updateWorkspace,
      updateIntegration,
      saveSite,
      logAudit,
    ],
  );

  return (
    <DataContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
