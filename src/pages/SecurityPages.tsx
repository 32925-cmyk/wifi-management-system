import React, { useMemo, useState } from 'react';
import { Check, CheckCheck, Download, Search, Shield } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { downloadCsv, formatRelativeTime } from '../lib/format.ts';
import type { SeverityLevel } from '../types/nexwave.ts';
import {
  PageHeader,
  SeverityLabel,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from '../components/ui/Primitives.tsx';

export function SecurityPage() {
  const { alerts, clients, acknowledgeAlert } = useData();
  const { permissions } = useAuth();
  const [severityFilter, setSeverityFilter] = useState<'all' | SeverityLevel>('all');

  const filtered = useMemo(
    () => alerts.filter((a) => severityFilter === 'all' || a.severity === severityFilter),
    [alerts, severityFilter],
  );

  const flaggedCount = clients.filter((c) => c.trustLevel === 'flagged' || c.status === 'blocked').length;
  const openCritical = alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Insights & Security / Network Security"
        title="Network Security Center"
        description="Review unknown-device detections, router offline events, outages, and high-bandwidth alerts."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface className="p-4">
          <p className="text-xs text-slate-500">Open Critical Alerts</p>
          <p className="font-mono text-2xl font-semibold text-[#FF5570] tabular-nums mt-1">{openCritical}</p>
        </Surface>
        <Surface className="p-4">
          <p className="text-xs text-slate-500">Flagged / Blocked Hosts</p>
          <p className="font-mono text-2xl font-semibold text-[#FFB547] tabular-nums mt-1">{flaggedCount}</p>
        </Surface>
        <Surface className="p-4">
          <p className="text-xs text-slate-500">Total Security Events</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1">{alerts.length}</p>
        </Surface>
        <Surface className="p-4">
          <p className="text-xs text-slate-500">Acknowledged</p>
          <p className="font-mono text-2xl font-semibold text-[#28D7A0] tabular-nums mt-1">
            {alerts.filter((a) => a.acknowledged).length}
          </p>
        </Surface>
      </div>

      <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#151D32] border border-slate-200 dark:border-slate-800 w-fit">
        {(['all', 'critical', 'warning', 'info'] as const).map((lvl) => (
          <button
            key={lvl}
            onClick={() => setSeverityFilter(lvl)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize ${
              severityFilter === lvl ? 'bg-white dark:bg-[#795BFF] text-slate-900 dark:text-white' : 'text-slate-500'
            }`}
          >
            {lvl === 'info' ? 'Informational' : lvl}
          </button>
        ))}
      </div>

      <Surface className="overflow-hidden">
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {filtered.map((a) => (
            <div key={a.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <SeverityLabel severity={a.severity} />
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">{a.category}</span>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono text-[11px] text-slate-500">{a.source}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{a.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{a.message}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {formatRelativeTime(a.createdAt)}
                </span>
                {a.acknowledged ? (
                  <StatusLabel status="active" label="Acknowledged" />
                ) : (
                  <button
                    disabled={!permissions.canManageSecurity}
                    onClick={() => void acknowledgeAlert(a.id, a.title)}
                    className={btnSecondaryClass}
                  >
                    <Check className="w-3.5 h-3.5" /> Acknowledge
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}

export function NotificationsPage() {
  const { notifications, workspace, markNotificationRead, markAllNotificationsRead, updateWorkspace } = useData();

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Insights & Security / Notifications"
        title="Notifications"
        description="Operational inbox and delivery preferences by alert severity."
        actions={
          <button onClick={() => void markAllNotificationsRead()} className={btnPrimaryClass}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Surface className="lg:col-span-2 divide-y divide-slate-100 dark:divide-slate-800/70">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start justify-between gap-4 ${n.read ? 'opacity-65' : ''}`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <SeverityLabel severity={n.severity} />
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{n.body}</p>
              </div>
              {!n.read && (
                <button
                  onClick={() => void markNotificationRead(n.id, true)}
                  className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </Surface>

        <Surface className="p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#795BFF]" />
            <h2 className="font-display text-sm font-semibold">Alert Preferences</h2>
          </div>
          {([
            ['notifyCritical', 'Critical router & security alerts'],
            ['notifyWarning', 'Warning CPU & quota alerts'],
            ['notifyNewDevice', 'New device connection alerts'],
            ['notifyHighBandwidth', 'High bandwidth anomaly alerts'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">{label}</span>
              <input
                type="checkbox"
                checked={Boolean(workspace?.[key])}
                onChange={(e) => void updateWorkspace({ [key]: e.target.checked })}
                className="accent-[#795BFF]"
              />
            </label>
          ))}
        </Surface>
      </div>
    </div>
  );
}

export function AuditLogsPage() {
  const { auditLogs, toast } = useData();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        l.actorEmail.toLowerCase().includes(q) ||
        (l.entityName || '').toLowerCase().includes(q) ||
        (l.details || '').toLowerCase().includes(q),
    );
  }, [auditLogs, search]);

  const handleExport = () => {
    downloadCsv(
      'nexwave-audit-logs.csv',
      ['Timestamp', 'Actor', 'Role', 'Action', 'Entity Type', 'Entity Name', 'Details'],
      filtered.map((l) => [l.createdAt, l.actorEmail, l.actorRole, l.action, l.entityType, l.entityName || '', l.details || '']),
    );
    toast('Audit logs exported as CSV');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Insights & Security / Audit Logs"
        title="Audit Logs"
        description="Immutable record of administrator and operator actions across the workspace."
        actions={
          <button onClick={handleExport} className={btnSecondaryClass}>
            <Download className="w-4 h-4" /> Export CSV
          </button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actor, action, or resource..."
          className={`${inputClass} pl-9`}
        />
      </div>

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Action</th>
                <th className="text-left font-medium px-3 py-3">Actor</th>
                <th className="text-left font-medium px-3 py-3">Target</th>
                <th className="text-left font-medium px-3 py-3">Details</th>
                <th className="text-right font-medium px-5 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-2.5 font-mono text-[11px] font-medium text-[#795BFF] dark:text-[#A894FF] whitespace-nowrap">
                    {l.action}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-slate-900 dark:text-slate-100">{l.actorEmail}</div>
                    <div className="text-[11px] text-slate-400">{l.actorRole.replace('_', ' ')}</div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                    {l.entityType} · {l.entityName || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                    {l.details}
                  </td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {formatRelativeTime(l.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
