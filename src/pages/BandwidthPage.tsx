import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, SlidersHorizontal } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatDataMb } from '../lib/format.ts';
import type { ConnectedClient, PriorityLevel } from '../types/nexwave.ts';
import {
  DeviceIcon,
  Modal,
  PageHeader,
  SimulatedNotice,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../components/ui/Primitives.tsx';

export function BandwidthPage() {
  const { clients, liveTelemetry, selectedSiteId, updateClient } = useData();
  const { permissions } = useAuth();
  const [editing, setEditing] = useState<ConnectedClient | null>(null);
  const [dlLimit, setDlLimit] = useState(200);
  const [ulLimit, setUlLimit] = useState(100);
  const [quotaGb, setQuotaGb] = useState(40);
  const [priority, setPriority] = useState<PriorityLevel>('normal');

  const siteClients = useMemo(
    () => (selectedSiteId === 'all' ? clients : clients.filter((c) => c.siteId === selectedSiteId)),
    [clients, selectedSiteId],
  );

  const sortedConsumers = useMemo(
    () =>
      [...siteClients].sort(
        (a, b) => (b.downloadMb || 0) + (b.uploadMb || 0) - ((a.downloadMb || 0) + (a.uploadMb || 0)),
      ),
    [siteClients],
  );

  const topChart = useMemo(
    () =>
      sortedConsumers.slice(0, 8).map((c) => ({
        name: c.name.split('—')[0].trim().slice(0, 14),
        measuredGb: Number((((c.downloadMb || 0) + (c.uploadMb || 0)) / 1024).toFixed(1)),
        quotaGb: c.dailyQuotaGb || 20,
      })),
    [sortedConsumers],
  );

  const quotaAlerts = useMemo(
    () =>
      siteClients.filter((c) => {
        const usedGb = ((c.downloadMb || 0) + (c.uploadMb || 0)) / 1024;
        return c.dailyQuotaGb && usedGb / c.dailyQuotaGb >= 0.7;
      }),
    [siteClients],
  );

  const openEditor = (c: ConnectedClient) => {
    setEditing(c);
    setDlLimit(c.downloadLimitMbps || 100);
    setUlLimit(c.uploadLimitMbps || 50);
    setQuotaGb(c.dailyQuotaGb || 20);
    setPriority(c.priority || 'normal');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateClient(
      editing.id,
      {
        downloadLimitMbps: Number(dlLimit),
        uploadLimitMbps: Number(ulLimit),
        dailyQuotaGb: Number(quotaGb),
        priority,
      },
      'bandwidth.update',
      `Set policy ${dlLimit}/${ulLimit} Mbps, ${quotaGb} GB quota (${priority}) on ${editing.name}`,
    );
    setEditing(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Operations / Bandwidth Management"
        title="Bandwidth Control"
        description="Distinguish configured speed caps and daily quotas from live measured throughput."
        actions={<SimulatedNotice label="Live measured stream · Simulated" />}
      />

      {quotaAlerts.length > 0 && (
        <Surface className="p-4 flex flex-wrap items-center gap-3 text-xs bg-[#FFB547]/8 border-[#FFB547]/30">
          <AlertTriangle className="w-4 h-4 text-[#FFB547] shrink-0" />
          <span className="font-medium text-slate-900 dark:text-slate-100">
            Usage Alerts: {quotaAlerts.length} client{quotaAlerts.length > 1 ? 's have' : ' has'} exceeded 70% of daily quota.
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {quotaAlerts.map((c) => c.name).slice(0, 3).join(' · ')}
          </span>
        </Surface>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface className="p-5">
          <div className="mb-3">
            <h2 className="font-display text-sm font-semibold">Measured Throughput (Real-Time)</h2>
            <p className="text-xs text-slate-500">Live aggregate traffic in Mbps</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={liveTelemetry}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1629', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="downloadMbps" stroke="#795BFF" fill="#795BFF" fillOpacity={0.22} name="Measured DL (Mbps)" />
                <Area type="monotone" dataKey="uploadMbps" stroke="#16C7D9" fill="#16C7D9" fillOpacity={0.16} name="Measured UL (Mbps)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="p-5">
          <div className="mb-3">
            <h2 className="font-display text-sm font-semibold">Measured Usage vs. Configured Quota</h2>
            <p className="text-xs text-slate-500">Top 8 clients in GB</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1629', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="measuredGb" fill="#16C7D9" radius={[4, 4, 0, 0]} name="Measured (GB)" />
                <Bar dataKey="quotaGb" fill="#795BFF" fillOpacity={0.45} radius={[4, 4, 0, 0]} name="Daily Quota (GB)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      </div>

      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold">Per-Client Policies & Measured Consumption</h2>
          <span className="text-xs text-slate-400">Configured limits vs. measured totals</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-5 py-3">Client</th>
                <th className="text-left font-medium px-3 py-3">Priority</th>
                <th className="text-right font-medium px-3 py-3">Configured Limit</th>
                <th className="text-right font-medium px-3 py-3">Measured DL / UL</th>
                <th className="text-right font-medium px-3 py-3">Quota Utilization</th>
                <th className="text-right font-medium px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {sortedConsumers.slice(0, 15).map((c) => {
                const usedGb = ((c.downloadMb || 0) + (c.uploadMb || 0)) / 1024;
                const quota = c.dailyQuotaGb || 20;
                const pct = Math.min(100, Math.round((usedGb / quota) * 100));
                const barColor = pct >= 85 ? 'bg-[#FF5570]' : pct >= 65 ? 'bg-[#FFB547]' : 'bg-[#28D7A0]';
                return (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                        <DeviceIcon type={c.deviceType} className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{c.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 capitalize text-slate-600 dark:text-slate-300">{c.priority || 'normal'}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#795BFF] dark:text-[#A894FF]">
                      {c.downloadLimitMbps || 0}↓ / {c.uploadLimitMbps || 0}↑ Mbps
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {formatDataMb(c.downloadMb)} / {formatDataMb(c.uploadMb)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-20 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="font-mono tabular-nums text-[11px] w-16 text-right">
                          {usedGb.toFixed(1)}/{quota}G
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        disabled={!permissions.canManageBandwidth}
                        onClick={() => openEditor(c)}
                        className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                      >
                        <SlidersHorizontal className="w-3 h-3" /> Edit Policy
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit Policy · ${editing?.name || ''}`}>
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Download Limit (Mbps)</label>
              <input type="number" min={1} max={10000} value={dlLimit} onChange={(e) => setDlLimit(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Upload Limit (Mbps)</label>
              <input type="number" min={1} max={10000} value={ulLimit} onChange={(e) => setUlLimit(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Daily Quota (GB)</label>
              <input type="number" min={1} max={10000} value={quotaGb} onChange={(e) => setQuotaGb(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>QoS Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)} className={inputClass}>
                <option value="high">High (Latency-sensitive)</option>
                <option value="normal">Normal</option>
                <option value="low">Low (Best effort)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>Apply Policy</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
