import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { downloadCsv } from '../lib/format.ts';
import {
  PageHeader,
  SimulatedNotice,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
} from '../components/ui/Primitives.tsx';

export function AnalyticsPage() {
  const { telemetryHistory, customers, clients, toast } = useData();
  const [windowDays, setWindowDays] = useState<7 | 14 | 30>(30);

  const sliced = useMemo(() => telemetryHistory.slice(-windowDays), [telemetryHistory, windowDays]);

  const totals = useMemo(() => {
    const dlGb = sliced.reduce((s, r) => s + r.downloadGb, 0);
    const ulGb = sliced.reduce((s, r) => s + r.uploadGb, 0);
    const outages = sliced.reduce((s, r) => s + (r.outages || 0), 0);
    const uptime = sliced.length ? sliced.reduce((s, r) => s + r.uptimePercent, 0) / sliced.length : 100;
    return { dlGb, ulGb, outages, uptime };
  }, [sliced]);

  const topCustomers = useMemo(
    () => [...customers].sort((a, b) => (b.monthlyUsageGb || 0) - (a.monthlyUsageGb || 0)).slice(0, 8),
    [customers],
  );

  const handleExportCsv = () => {
    downloadCsv(
      `nexwave-analytics-${windowDays}d.csv`,
      ['Date', 'Download (GB)', 'Upload (GB)', 'Avg Clients', 'Uptime (%)', 'Outages'],
      sliced.map((r) => [r.date, r.downloadGb, r.uploadGb, r.avgClients, r.uptimePercent, r.outages || 0]),
    );
    toast(`Exported ${sliced.length}-day analytics CSV`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Insights & Security / Analytics"
        title="Network Analytics & Reports"
        description="Analyze historical bandwidth trends, uptime SLAs, outages, and subscriber consumption."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <SimulatedNotice label="Historical demo records" />
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#151D32] border border-slate-200 dark:border-slate-800">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setWindowDays(d)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    windowDays === d ? 'bg-white dark:bg-[#795BFF] text-slate-900 dark:text-white' : 'text-slate-500'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
            <button onClick={handleExportCsv} className={btnSecondaryClass}>
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button onClick={() => window.print()} className={btnPrimaryClass}>
              <Printer className="w-4 h-4" /> Print PDF Report
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface className="p-4 print-surface">
          <p className="text-xs text-slate-500">Total Download ({windowDays}d)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1">{(totals.dlGb / 1000).toFixed(2)} TB</p>
        </Surface>
        <Surface className="p-4 print-surface">
          <p className="text-xs text-slate-500">Total Upload ({windowDays}d)</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1">{(totals.ulGb / 1000).toFixed(2)} TB</p>
        </Surface>
        <Surface className="p-4 print-surface">
          <p className="text-xs text-slate-500">Average Uptime</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1 text-[#28D7A0]">{totals.uptime.toFixed(2)}%</p>
        </Surface>
        <Surface className="p-4 print-surface">
          <p className="text-xs text-slate-500">Recorded Outages</p>
          <p className="font-mono text-2xl font-semibold tabular-nums mt-1">{totals.outages}</p>
        </Surface>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface className="p-5 print-surface">
          <h2 className="font-display text-sm font-semibold mb-4">Daily Bandwidth Consumption (GB)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sliced}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1629', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="downloadGb" fill="#795BFF" radius={[3, 3, 0, 0]} name="Download (GB)" />
                <Bar dataKey="uploadGb" fill="#16C7D9" radius={[3, 3, 0, 0]} name="Upload (GB)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface className="p-5 print-surface">
          <h2 className="font-display text-sm font-semibold mb-4">Connected-Device & Uptime Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sliced}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" domain={[98.5, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#0F1629', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, fontSize: 12 }} />
                <Line yAxisId="left" type="monotone" dataKey="avgClients" stroke="#16C7D9" strokeWidth={2} dot={false} name="Avg Clients" />
                <Line yAxisId="right" type="monotone" dataKey="uptimePercent" stroke="#28D7A0" strokeWidth={2} dot={false} name="Uptime (%)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      </div>

      <Surface className="overflow-hidden print-surface">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold">Top Customer Usage</h2>
          <span className="text-xs text-slate-400 tabular-nums">{clients.length} total endpoints</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Customer</th>
                <th className="text-left font-medium px-3 py-2.5">Email</th>
                <th className="text-right font-medium px-5 py-2.5">Monthly Usage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {topCustomers.map((cu) => (
                <tr key={cu.id}>
                  <td className="px-5 py-2.5 font-medium">{cu.fullName}</td>
                  <td className="px-3 py-2.5 text-slate-500 font-mono text-[11px]">{cu.email}</td>
                  <td className="px-5 py-2.5 text-right font-mono tabular-nums">{(cu.monthlyUsageGb || 0).toLocaleString()} GB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
