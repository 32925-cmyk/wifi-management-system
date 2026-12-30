import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  HeartPulse,
  Radio,
  Router,
  ServerOff,
  Wifi,
} from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import {
  DeviceIcon,
  KpiCard,
  PageHeader,
  SeverityLabel,
  SimulatedNotice,
  StatusLabel,
  Surface,
  TableSkeleton,
} from '../components/ui/Primitives.tsx';
import { formatDataMb, formatRelativeTime, formatUptime } from '../lib/format.ts';

type RangeKey = 'today' | '7d' | '30d' | 'custom';

const PIE_COLORS = ['#795BFF', '#16C7D9', '#28D7A0', '#FFB547', '#94A3B8'];

export function DashboardPage() {
  const {
    loading,
    selectedSiteId,
    sites,
    routers,
    accessPoints,
    clients,
    alerts,
    auditLogs,
    liveTelemetry,
    telemetryHistory,
  } = useData();

  const [range, setRange] = useState<RangeKey>('today');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date(Date.now() - 10 * 86400_000);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const siteRouters = useMemo(
    () => (selectedSiteId === 'all' ? routers : routers.filter((r) => r.siteId === selectedSiteId)),
    [routers, selectedSiteId],
  );
  const siteAps = useMemo(
    () => (selectedSiteId === 'all' ? accessPoints : accessPoints.filter((a) => a.siteId === selectedSiteId)),
    [accessPoints, selectedSiteId],
  );
  const siteClients = useMemo(
    () => (selectedSiteId === 'all' ? clients : clients.filter((c) => c.siteId === selectedSiteId)),
    [clients, selectedSiteId],
  );
  const siteAlerts = useMemo(
    () => (selectedSiteId === 'all' ? alerts : alerts.filter((a) => a.siteId === selectedSiteId)),
    [alerts, selectedSiteId],
  );

  const latestTick = liveTelemetry[liveTelemetry.length - 1];
  const siteScale = selectedSiteId === 'all' ? 1 : Math.max(0.25, siteRouters.length / Math.max(1, routers.length));

  const chartData = useMemo(() => {
    if (range === 'today') {
      return liveTelemetry.map((p) => ({
        name: p.label,
        download: Math.round(p.downloadMbps * siteScale),
        upload: Math.round(p.uploadMbps * siteScale),
      }));
    }
    let slice = telemetryHistory;
    if (range === '7d') slice = telemetryHistory.slice(-7);
    if (range === 'custom') {
      slice = telemetryHistory.filter((r) => r.date >= customStart && r.date <= customEnd);
    }
    return slice.map((r) => ({
      name: r.date.slice(5),
      download: Math.round(r.downloadGb * siteScale),
      upload: Math.round(r.uploadGb * siteScale),
    }));
  }, [customEnd, customStart, liveTelemetry, range, siteScale, telemetryHistory]);

  const kpis = useMemo(() => {
    const connected = siteClients.filter((c) => c.status === 'connected').length;
    const onlineRouters = siteRouters.filter((r) => r.status === 'online').length;
    const onlineAps = siteAps.filter((a) => a.status === 'online').length;
    const offlineDevices =
      siteRouters.filter((r) => r.status === 'offline').length +
      siteAps.filter((a) => a.status === 'offline').length +
      siteClients.filter((c) => c.status === 'disconnected').length;

    const dlMbps = latestTick ? Math.round(latestTick.downloadMbps * siteScale) : siteRouters.reduce((s, r) => s + (r.downloadMbps || 0), 0);
    const ulMbps = latestTick ? Math.round(latestTick.uploadMbps * siteScale) : siteRouters.reduce((s, r) => s + (r.uploadMbps || 0), 0);
    const avgUptime =
      telemetryHistory.length > 0
        ? telemetryHistory.reduce((s, r) => s + r.uptimePercent, 0) / telemetryHistory.length
        : 99.92;
    const healthScore = Math.max(
      70,
      Math.round(
        ((onlineRouters + onlineAps) / Math.max(1, siteRouters.length + siteAps.length)) * 100,
      ),
    );
    return { connected, onlineRouters, onlineAps, offlineDevices, dlMbps, ulMbps, avgUptime, healthScore };
  }, [latestTick, siteAps, siteClients, siteRouters, siteScale, telemetryHistory]);

  const deviceDistribution = useMemo(() => {
    const counts: Record<string, number> = { laptop: 0, phone: 0, tablet: 0, tv: 0, iot: 0 };
    for (const c of siteClients) counts[c.deviceType] = (counts[c.deviceType] || 0) + 1;
    return [
      { name: 'Laptops', value: counts.laptop },
      { name: 'Phones', value: counts.phone },
      { name: 'Tablets', value: counts.tablet },
      { name: 'TVs', value: counts.tv },
      { name: 'IoT', value: counts.iot },
    ].filter((d) => d.value > 0);
  }, [siteClients]);

  const topConsumers = useMemo(
    () =>
      [...siteClients]
        .sort((a, b) => (b.downloadMb || 0) + (b.uploadMb || 0) - ((a.downloadMb || 0) + (a.uploadMb || 0)))
        .slice(0, 6),
    [siteClients],
  );

  const selectedSiteName =
    selectedSiteId === 'all' ? 'All Sites' : sites.find((s) => s.id === selectedSiteId)?.name || 'Site';

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={`Operations / Overview / ${selectedSiteName}`}
        title="Network Operations Dashboard"
        description="Live throughput, infrastructure health, active client distribution, and security alerts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SimulatedNotice label="Simulated telemetry" />
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#151D32] border border-slate-200 dark:border-slate-800">
              {([
                ['today', 'Today'],
                ['7d', '7D'],
                ['30d', '30D'],
                ['custom', 'Custom'],
              ] as Array<[RangeKey, string]>).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setRange(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    range === key
                      ? 'bg-white dark:bg-[#795BFF] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {range === 'custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-1 rounded-md bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-1 rounded-md bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-700 text-xs font-mono"
                />
              </div>
            )}
          </div>
        }
      />

      {/* 8 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Connected Clients"
          value={kpis.connected}
          meta={`${siteClients.length} total tracked`}
          icon={Radio}
          accent="violet"
        />
        <KpiCard
          label="Active Routers"
          value={`${kpis.onlineRouters}/${siteRouters.length}`}
          meta="Core & edge gateways"
          icon={Router}
          accent="cyan"
        />
        <KpiCard
          label="Active Access Points"
          value={`${kpis.onlineAps}/${siteAps.length}`}
          meta="WiFi 6/6E/7 radios"
          icon={Wifi}
          accent="green"
        />
        <KpiCard
          label="Offline Devices"
          value={kpis.offlineDevices}
          meta={kpis.offlineDevices > 0 ? 'Requires attention' : 'All devices reachable'}
          icon={ServerOff}
          accent={kpis.offlineDevices > 0 ? 'red' : 'green'}
        />
        <KpiCard
          label="Download Bandwidth"
          value={`${kpis.dlMbps} Mbps`}
          meta={latestTick ? `Latency ${latestTick.latencyMs} ms` : 'Peak aggregate'}
          icon={ArrowDownRight}
          accent="violet"
        />
        <KpiCard
          label="Upload Bandwidth"
          value={`${kpis.ulMbps} Mbps`}
          meta={latestTick ? `Loss ${latestTick.packetLossPct}%` : 'Upstream aggregate'}
          icon={ArrowUpRight}
          accent="cyan"
        />
        <KpiCard
          label="Network Uptime"
          value={`${kpis.avgUptime.toFixed(2)}%`}
          meta="30-day rolling average"
          icon={Activity}
          accent="green"
        />
        <KpiCard
          label="Overall Health"
          value={`${kpis.healthScore}%`}
          meta={kpis.healthScore >= 90 ? 'Nominal' : 'Degraded nodes present'}
          icon={HeartPulse}
          accent={kpis.healthScore >= 90 ? 'green' : 'amber'}
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <Surface className="lg:col-span-2 p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                {range === 'today' ? 'Real-Time Bandwidth Throughput' : 'Historical Bandwidth Consumption'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {range === 'today' ? 'Measured in Mbps (streaming live over WebSocket)' : 'Daily aggregate in GB'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#795BFF]" /> Download
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#16C7D9]" /> Upload
              </span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="nxDlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#795BFF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#795BFF" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="nxUlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16C7D9" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#16C7D9" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1629',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area type="monotone" dataKey="download" stroke="#795BFF" strokeWidth={2} fill="url(#nxDlGrad)" name={range === 'today' ? 'Download (Mbps)' : 'Download (GB)'} />
                <Area type="monotone" dataKey="upload" stroke="#16C7D9" strokeWidth={2} fill="url(#nxUlGrad)" name={range === 'today' ? 'Upload (Mbps)' : 'Upload (GB)'} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Device Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown by client category ({siteClients.length} devices)
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  stroke="none"
                >
                  {deviceDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1629',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            {deviceDistribution.map((d, idx) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className="w-2.5 h-2.5 rounded-sm"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {d.name}
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {d.value}
                </span>
              </div>
            ))}
          </div>
        </Surface>
      </div>

      {/* Router Status & Top Consumers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">Router Status Overview</h2>
            <Link to="/routers" className="text-xs font-medium text-[#795BFF] hover:underline">
              Manage routers
            </Link>
          </div>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Router</th>
                    <th className="text-left font-medium px-3 py-2.5">Status</th>
                    <th className="text-right font-medium px-3 py-2.5">CPU</th>
                    <th className="text-right font-medium px-5 py-2.5">Uptime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {siteRouters.map((rtr) => {
                    const live = latestTick?.routerDeltas.find((d) => d.id === rtr.id);
                    const cpu = rtr.status === 'offline' ? 0 : (live?.cpuPercent ?? rtr.cpuPercent ?? 0);
                    return (
                      <tr key={rtr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-2.5">
                          <Link to={`/routers/${rtr.id}`} className="font-medium text-slate-900 dark:text-slate-100 hover:text-[#795BFF]">
                            {rtr.name}
                          </Link>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {rtr.ipAddress} · {rtr.model}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusLabel status={rtr.status} />
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {rtr.status === 'offline' ? '—' : `${cpu}%`}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatUptime(rtr.uptimeSeconds)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Surface>

        <Surface className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">Top Bandwidth Consumers</h2>
            <Link to="/bandwidth" className="text-xs font-medium text-[#795BFF] hover:underline">
              Policies
            </Link>
          </div>
          {loading ? (
            <TableSkeleton rows={5} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-5 py-2.5">Client Device</th>
                    <th className="text-right font-medium px-3 py-2.5">Download</th>
                    <th className="text-right font-medium px-3 py-2.5">Upload</th>
                    <th className="text-right font-medium px-5 py-2.5">Cap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {topConsumers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-2.5">
                        <Link to={`/clients/${c.id}`} className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100 hover:text-[#795BFF]">
                          <DeviceIcon type={c.deviceType} className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[190px]">{c.name}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatDataMb(c.downloadMb)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatDataMb(c.uploadMb)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {c.downloadLimitMbps || 0}M
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Surface>
      </div>

      {/* Security Alerts & Recent Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">Recent Security Alerts</h2>
            <Link to="/security" className="text-xs font-medium text-[#795BFF] hover:underline">
              Security center
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {siteAlerts.slice(0, 5).map((a) => (
              <div key={a.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <SeverityLabel severity={a.severity} />
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">{a.source}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{a.title}</p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {formatRelativeTime(a.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Surface>

        <Surface className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">Network Activity Timeline</h2>
            <Link to="/audit-logs" className="text-xs font-medium text-[#795BFF] hover:underline">
              Audit logs
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {log.action} · <span className="text-[#795BFF]">{log.entityName || log.entityType}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {log.details}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </Surface>
      </div>
    </div>
  );
}
