import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Pencil, Plus, RefreshCw, Router, Trash2 } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatUptime, slugId } from '../lib/format.ts';
import type { HealthStatus, ProviderType, RouterDevice } from '../types/nexwave.ts';
import {
  ConfirmDialog,
  Modal,
  PageHeader,
  SimulatedNotice,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../components/ui/Primitives.tsx';

const routerSchema = z.object({
  name: z.string().min(2).max(120),
  siteId: z.string().min(1),
  manufacturer: z.string().min(2).max(80),
  model: z.string().min(2).max(80),
  ipAddress: z.string().min(7).max(64),
  macAddress: z.string().min(11).max(32),
  firmware: z.string().max(64).optional(),
  providerType: z.enum(['demo', 'mikrotik', 'omada', 'unifi']),
  status: z.enum(['online', 'degraded', 'offline']),
});

type RouterFormValues = z.infer<typeof routerSchema>;

export function RoutersPage() {
  const { routers, sites, accessPoints, clients, selectedSiteId, liveTelemetry, saveRouter, deleteRouter, toast } = useData();
  const { permissions } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RouterDevice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RouterDevice | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  const form = useForm<RouterFormValues>({
    resolver: zodResolver(routerSchema) as never,
    defaultValues: {
      name: '',
      siteId: sites[0]?.id || 'site-hq',
      manufacturer: 'MikroTik',
      model: 'CCR2004-16G-2S+',
      ipAddress: '10.10.0.5',
      macAddress: '48:A9:8A:99:10:05',
      firmware: 'RouterOS 7.15',
      providerType: 'demo',
      status: 'online',
    },
  });

  const latestTick = liveTelemetry[liveTelemetry.length - 1];

  const filtered = useMemo(
    () => (selectedSiteId === 'all' ? routers : routers.filter((r) => r.siteId === selectedSiteId)),
    [routers, selectedSiteId],
  );

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: '',
      siteId: selectedSiteId !== 'all' ? selectedSiteId : sites[0]?.id || 'site-hq',
      manufacturer: 'MikroTik',
      model: 'CCR2004-16G-2S+',
      ipAddress: '10.10.0.5',
      macAddress: '48:A9:8A:99:10:05',
      firmware: 'RouterOS 7.15',
      providerType: 'demo',
      status: 'online',
    });
    setModalOpen(true);
  };

  const openEdit = (r: RouterDevice) => {
    setEditing(r);
    form.reset({
      name: r.name,
      siteId: r.siteId,
      manufacturer: r.manufacturer,
      model: r.model,
      ipAddress: r.ipAddress,
      macAddress: r.macAddress,
      firmware: r.firmware || '',
      providerType: r.providerType || 'demo',
      status: r.status,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: RouterFormValues) => {
    await saveRouter({
      id: editing?.id || slugId('rtr'),
      ...values,
      providerType: values.providerType as ProviderType,
      status: values.status as HealthStatus,
      uptimeSeconds: editing?.uptimeSeconds ?? 3600,
      cpuPercent: editing?.cpuPercent ?? 24,
      memoryPercent: editing?.memoryPercent ?? 42,
      downloadMbps: editing?.downloadMbps ?? 210,
      uploadMbps: editing?.uploadMbps ?? 84,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setModalOpen(false);
  };

  const testRouter = async (r: RouterDevice) => {
    setTestingId(r.id);
    try {
      const res = await fetch(`/api/providers/${r.providerType || 'demo'}/test`, { method: 'POST' });
      const data = (await res.json()) as { connected?: boolean; message?: string };
      toast(data.message || 'Check complete', data.connected ? 'success' : 'info');
    } catch {
      toast('Unable to run connectivity check.', 'error');
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Operations / Routers & Devices"
        title="Routers & Access Points"
        description="Monitor core gateways, firmware baselines, live load, and hardware controller bindings."
        actions={
          <>
            <SimulatedNotice />
            <button
              onClick={openCreate}
              disabled={!permissions.canManageRouters}
              className={btnPrimaryClass}
            >
              <Plus className="w-4 h-4" />
              Add Router
            </button>
          </>
        }
      />

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-5 py-3">Router</th>
                <th className="text-left font-medium px-3 py-3">IP / MAC</th>
                <th className="text-left font-medium px-3 py-3">Firmware · Adapter</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-right font-medium px-3 py-3">CPU / RAM</th>
                <th className="text-right font-medium px-3 py-3">Traffic</th>
                <th className="text-right font-medium px-3 py-3">APs / Clients</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((r) => {
                const aps = accessPoints.filter((a) => a.routerId === r.id);
                const cliCount = clients.filter((c) => aps.some((a) => a.id === c.accessPointId) && c.status === 'connected').length;
                const live = latestTick?.routerDeltas.find((d) => d.id === r.id);
                const cpu = r.status === 'offline' ? 0 : (live?.cpuPercent ?? r.cpuPercent ?? 0);
                const mem = r.status === 'offline' ? 0 : (live?.memoryPercent ?? r.memoryPercent ?? 0);
                const dl = r.status === 'offline' ? 0 : (live?.downloadMbps ?? r.downloadMbps ?? 0);
                const ul = r.status === 'offline' ? 0 : (live?.uploadMbps ?? r.uploadMbps ?? 0);

                return (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3">
                      <Link to={`/routers/${r.id}`} className="font-medium text-slate-900 dark:text-slate-100 hover:text-[#795BFF]">
                        {r.name}
                      </Link>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {r.manufacturer} {r.model}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      <div>{r.ipAddress}</div>
                      <div className="text-slate-400">{r.macAddress}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                      <div>{r.firmware || '—'}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                        {r.providerType || 'demo'} provider
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusLabel status={r.status} />
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                        {formatUptime(r.uptimeSeconds)}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {r.status === 'offline' ? '—' : `${cpu}% / ${mem}%`}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {r.status === 'offline' ? '—' : `${dl}↓ / ${ul}↑ M`}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {aps.length} / {cliCount}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => void testRouter(r)}
                          disabled={testingId === r.id}
                          className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                        >
                          <RefreshCw className={`w-3 h-3 ${testingId === r.id ? 'animate-spin' : ''}`} />
                          Test
                        </button>
                        <button
                          disabled={!permissions.canManageRouters}
                          onClick={() => openEdit(r)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          disabled={!permissions.canDeleteDestructive}
                          onClick={() => setDeleteTarget(r)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF5570] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>

      {/* Access Points Summary */}
      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold">Managed Access Points ({accessPoints.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Access Point</th>
                <th className="text-left font-medium px-3 py-2.5">Upstream Router</th>
                <th className="text-left font-medium px-3 py-2.5">Channel</th>
                <th className="text-left font-medium px-3 py-2.5">Status</th>
                <th className="text-right font-medium px-5 py-2.5">Connected Clients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {accessPoints
                .filter((ap) => selectedSiteId === 'all' || ap.siteId === selectedSiteId)
                .map((ap) => {
                  const parent = routers.find((r) => r.id === ap.routerId);
                  return (
                    <tr key={ap.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-2.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">{ap.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">{ap.model} · {ap.ipAddress}</div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{parent?.name || ap.routerId}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{ap.channel}</td>
                      <td className="px-3 py-2.5"><StatusLabel status={ap.status} /></td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums">{ap.clientsCount || 0}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Surface>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Router · ${editing.name}` : 'Add Router'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Router Name</label>
              <input {...form.register('name')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Site</label>
              <select {...form.register('siteId')} className={inputClass}>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Manufacturer</label>
              <input {...form.register('manufacturer')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Model</label>
              <input {...form.register('model')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>IP Address</label>
              <input {...form.register('ipAddress')} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>MAC Address</label>
              <input {...form.register('macAddress')} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Firmware</label>
              <input {...form.register('firmware')} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Provider Adapter</label>
              <select {...form.register('providerType')} className={inputClass}>
                <option value="demo">Demo Simulation Provider</option>
                <option value="mikrotik">MikroTik RouterOS API</option>
                <option value="omada">TP-Link Omada Controller</option>
                <option value="unifi">Ubiquiti UniFi Controller</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select {...form.register('status')} className={inputClass}>
                <option value="online">Online</option>
                <option value="degraded">Degraded</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>{editing ? 'Save Changes' : 'Add Router'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void deleteRouter(deleteTarget.id, deleteTarget.name);
            setDeleteTarget(null);
          }
        }}
        title="Delete Router"
        message={`Remove "${deleteTarget?.name}" from inventory?`}
      />
    </div>
  );
}

export function RouterDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { routers, sites, accessPoints, liveTelemetry, toast } = useData();
  const [testing, setTesting] = useState(false);

  const router = routers.find((r) => r.id === id);
  if (!router) {
    return (
      <Surface className="p-8 text-center space-y-3">
        <Router className="w-8 h-8 mx-auto text-slate-400" />
        <p className="text-sm font-medium">Router not found</p>
        <button onClick={() => navigate('/routers')} className={btnSecondaryClass}>Back to Routers</button>
      </Surface>
    );
  }

  const site = sites.find((s) => s.id === router.siteId);
  const connectedAps = accessPoints.filter((a) => a.routerId === router.id);
  const perfData = liveTelemetry.map((p) => {
    const delta = p.routerDeltas.find((d) => d.id === router.id);
    return {
      time: p.label,
      download: delta?.downloadMbps ?? router.downloadMbps ?? 0,
      upload: delta?.uploadMbps ?? router.uploadMbps ?? 0,
      cpu: delta?.cpuPercent ?? router.cpuPercent ?? 0,
    };
  });

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch(`/api/providers/${router.providerType || 'demo'}/test`, { method: 'POST' });
      const data = (await res.json()) as { connected?: boolean; message?: string };
      toast(data.message || 'Check complete', data.connected ? 'success' : 'info');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={`Operations / Routers / ${router.name}`}
        title={router.name}
        description={`${router.manufacturer} ${router.model} · ${site?.name || router.siteId} · ${router.ipAddress}`}
        actions={
          <>
            <button onClick={() => navigate('/routers')} className={btnSecondaryClass}>
              <ArrowLeft className="w-4 h-4" /> All Routers
            </button>
            <button onClick={() => void handleTest()} disabled={testing} className={btnPrimaryClass}>
              <RefreshCw className={`w-4 h-4 ${testing ? 'animate-spin' : ''}`} />
              Test Connectivity
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Status</p>
          <StatusLabel status={router.status} />
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Uptime</p>
          <p className="font-mono text-lg font-semibold tabular-nums">{formatUptime(router.uptimeSeconds)}</p>
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">CPU / Memory</p>
          <p className="font-mono text-lg font-semibold tabular-nums">
            {router.status === 'offline' ? '—' : `${router.cpuPercent || 0}% / ${router.memoryPercent || 0}%`}
          </p>
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Firmware</p>
          <p className="font-mono text-sm font-semibold">{router.firmware || '—'}</p>
        </Surface>
      </div>

      <Surface className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-sm font-semibold">Live Throughput Stream</h2>
          <SimulatedNotice />
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={perfData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#0F1629', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, fontSize: 12 }} />
              <Area type="monotone" dataKey="download" stroke="#795BFF" fill="#795BFF" fillOpacity={0.18} name="Download (Mbps)" />
              <Area type="monotone" dataKey="upload" stroke="#16C7D9" fill="#16C7D9" fillOpacity={0.14} name="Upload (Mbps)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Surface>

      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold">Connected Access Points ({connectedAps.length})</h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {connectedAps.map((ap) => (
            <div key={ap.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">{ap.name}</p>
                <p className="font-mono text-[11px] text-slate-400">{ap.ipAddress} · {ap.channel}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-mono tabular-nums text-slate-500">{ap.clientsCount || 0} clients</span>
                <StatusLabel status={ap.status} />
              </div>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}
