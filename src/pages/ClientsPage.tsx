import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Pause,
  Play,
  PowerOff,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatDataMb, formatRelativeTime, formatUptime } from '../lib/format.ts';
import type { ConnectedClient, DeviceType } from '../types/nexwave.ts';
import {
  DeviceIcon,
  Drawer,
  PageHeader,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
} from '../components/ui/Primitives.tsx';

const PAGE_SIZE = 10;

export function ClientsPage() {
  const { clients, accessPoints, networks, selectedSiteId, updateClient } = useData();
  const { permissions } = useAuth();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ConnectedClient['status']>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | DeviceType>('all');
  const [sortBy, setSortBy] = useState<'usage' | 'name' | 'duration'>('usage');
  const [page, setPage] = useState(1);
  const [drawerClientId, setDrawerClientId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (selectedSiteId !== 'all' && c.siteId !== selectedSiteId) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (typeFilter !== 'all' && c.deviceType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.macAddress.toLowerCase().includes(q) ||
        (c.ipAddress || '').toLowerCase().includes(q) ||
        (c.vendor || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'duration') return (b.connectedSeconds || 0) - (a.connectedSeconds || 0);
      return (b.downloadMb || 0) + (b.uploadMb || 0) - ((a.downloadMb || 0) + (a.uploadMb || 0));
    });
  }, [clients, search, selectedSiteId, sortBy, statusFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const drawerClient = clients.find((c) => c.id === drawerClientId) || null;

  const openDrawer = (c: ConnectedClient) => {
    setDrawerClientId(c.id);
    setRenameValue(c.name);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Operations / Connected Clients"
        title="Connected Clients"
        description="Monitor active endpoints, pause or block internet access, rename hosts, and classify trust level."
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search device, MAC, IP, vendor..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'all' | ConnectedClient['status']);
            setPage(1);
          }}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Statuses</option>
          <option value="connected">Connected</option>
          <option value="paused">Paused</option>
          <option value="blocked">Blocked</option>
          <option value="disconnected">Disconnected</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'all' | DeviceType);
            setPage(1);
          }}
          className={`${inputClass} w-auto`}
        >
          <option value="all">All Device Types</option>
          <option value="laptop">Laptop</option>
          <option value="phone">Phone</option>
          <option value="tablet">Tablet</option>
          <option value="tv">Television</option>
          <option value="iot">IoT</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'usage' | 'name' | 'duration')}
          className={`${inputClass} w-auto`}
        >
          <option value="usage">Sort: Bandwidth Usage</option>
          <option value="duration">Sort: Duration</option>
          <option value="name">Sort: Name</option>
        </select>
        <span className="text-xs text-slate-500 ml-auto tabular-nums">{filtered.length} devices</span>
      </div>

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-medium px-5 py-3">Device</th>
                <th className="text-left font-medium px-3 py-3">IP / MAC</th>
                <th className="text-left font-medium px-3 py-3">Access Point</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-left font-medium px-3 py-3">Trust</th>
                <th className="text-right font-medium px-3 py-3">Duration</th>
                <th className="text-right font-medium px-3 py-3">DL / UL</th>
                <th className="text-right font-medium px-5 py-3">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {paged.map((c) => {
                const ap = accessPoints.find((a) => a.id === c.accessPointId);
                return (
                  <tr
                    key={c.id}
                    onClick={() => openDrawer(c)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <DeviceIcon type={c.deviceType} className="w-4 h-4 text-[#795BFF] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[200px]">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{c.vendor || c.deviceType}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px]">
                      <div className="text-slate-700 dark:text-slate-200">{c.ipAddress || '—'}</div>
                      <div className="text-slate-400">{c.macAddress}</div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ap?.name || c.accessPointId}
                    </td>
                    <td className="px-3 py-2.5"><StatusLabel status={c.status} /></td>
                    <td className="px-3 py-2.5"><StatusLabel status={c.trustLevel} /></td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {formatUptime(c.connectedSeconds)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      <span className="text-slate-800 dark:text-slate-200">{formatDataMb(c.downloadMb)}</span>
                      <span className="text-slate-400"> / {formatDataMb(c.uploadMb)}</span>
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(c.lastActivity)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500 tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={`${btnSecondaryClass} px-3 py-1`}
            >
              Previous
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className={`${btnSecondaryClass} px-3 py-1`}
            >
              Next
            </button>
          </div>
        </div>
      </Surface>

      {/* Device Detail & Actions Drawer */}
      <Drawer
        open={Boolean(drawerClient)}
        onClose={() => setDrawerClientId(null)}
        title={drawerClient?.name || ''}
        subtitle={drawerClient ? `${drawerClient.macAddress} · ${drawerClient.ipAddress}` : ''}
      >
        {drawerClient && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1020]">
                <p className="text-slate-400 mb-1">Connection</p>
                <StatusLabel status={drawerClient.status} />
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1020]">
                <p className="text-slate-400 mb-1">Trust Level</p>
                <StatusLabel status={drawerClient.trustLevel} />
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1020]">
                <p className="text-slate-400 mb-1">Download Used</p>
                <p className="font-mono font-semibold tabular-nums">{formatDataMb(drawerClient.downloadMb)}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1020]">
                <p className="text-slate-400 mb-1">Upload Used</p>
                <p className="font-mono font-semibold tabular-nums">{formatDataMb(drawerClient.uploadMb)}</p>
              </div>
            </div>

            <div className="space-y-2 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Network SSID</span>
                <span className="font-mono">{networks.find((n) => n.id === drawerClient.networkId)?.ssid || drawerClient.networkId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Signal Strength</span>
                <span className="font-mono tabular-nums">{drawerClient.signalDbm || -55} dBm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Configured Limit</span>
                <span className="font-mono tabular-nums">{drawerClient.downloadLimitMbps || 0}/{drawerClient.uploadLimitMbps || 0} Mbps</span>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">Rename Device</label>
              <div className="flex gap-2">
                <input
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className={inputClass}
                />
                <button
                  disabled={!permissions.canControlClients || !renameValue.trim()}
                  onClick={() =>
                    void updateClient(
                      drawerClient.id,
                      { name: renameValue.trim() },
                      'client.rename',
                      `Renamed device to ${renameValue.trim()}`,
                    )
                  }
                  className={btnPrimaryClass}
                >
                  Save
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
              {drawerClient.status === 'paused' ? (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { status: 'connected' }, 'client.resume', `Resumed internet for ${drawerClient.name}`)}
                  className={btnSecondaryClass}
                >
                  <Play className="w-3.5 h-3.5 text-[#28D7A0]" /> Resume
                </button>
              ) : (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { status: 'paused' }, 'client.pause', `Paused internet for ${drawerClient.name}`)}
                  className={btnSecondaryClass}
                >
                  <Pause className="w-3.5 h-3.5 text-[#FFB547]" /> Pause Internet
                </button>
              )}

              {drawerClient.status === 'blocked' ? (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { status: 'connected' }, 'client.unblock', `Unblocked ${drawerClient.name}`)}
                  className={btnSecondaryClass}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#28D7A0]" /> Unblock
                </button>
              ) : (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { status: 'blocked' }, 'client.block', `Blocked ${drawerClient.name}`)}
                  className={btnSecondaryClass}
                >
                  <Ban className="w-3.5 h-3.5 text-[#FF5570]" /> Block Device
                </button>
              )}

              <button
                disabled={!permissions.canControlClients}
                onClick={() => void updateClient(drawerClient.id, { status: 'disconnected' }, 'client.disconnect', `Disconnected ${drawerClient.name}`)}
                className={btnSecondaryClass}
              >
                <PowerOff className="w-3.5 h-3.5" /> Disconnect
              </button>

              {drawerClient.trustLevel === 'trusted' ? (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { trustLevel: 'unknown' }, 'client.untrust', `Marked ${drawerClient.name} as unknown`)}
                  className={btnSecondaryClass}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-[#FFB547]" /> Mark Unknown
                </button>
              ) : (
                <button
                  disabled={!permissions.canControlClients}
                  onClick={() => void updateClient(drawerClient.id, { trustLevel: 'trusted' }, 'client.trust', `Marked ${drawerClient.name} as trusted`)}
                  className={btnSecondaryClass}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#28D7A0]" /> Mark Trusted
                </button>
              )}
            </div>

            <Link
              to={`/clients/${drawerClient.id}`}
              className="block text-center text-xs font-medium text-[#795BFF] hover:underline pt-2"
            >
              Open full device history page →
            </Link>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export function ClientDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { clients, networks, accessPoints, auditLogs, updateClient } = useData();
  const { permissions } = useAuth();
  const client = clients.find((c) => c.id === id);

  if (!client) {
    return (
      <Surface className="p-8 text-center space-y-3">
        <p className="text-sm font-medium">Client device not found.</p>
        <button onClick={() => navigate('/clients')} className={btnSecondaryClass}>Back to Clients</button>
      </Surface>
    );
  }

  const ap = accessPoints.find((a) => a.id === client.accessPointId);
  const net = networks.find((n) => n.id === client.networkId);
  const history = auditLogs.filter((l) => l.entityName === client.name);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={`Operations / Clients / ${client.name}`}
        title={client.name}
        description={`${client.vendor || client.deviceType} · ${client.macAddress} · ${client.ipAddress}`}
        actions={
          <>
            <button onClick={() => navigate('/clients')} className={btnSecondaryClass}>
              <ArrowLeft className="w-4 h-4" /> All Clients
            </button>
            <button
              disabled={!permissions.canControlClients}
              onClick={() =>
                void updateClient(
                  client.id,
                  { status: client.status === 'blocked' ? 'connected' : 'blocked' },
                  client.status === 'blocked' ? 'client.unblock' : 'client.block',
                  `${client.status === 'blocked' ? 'Unblocked' : 'Blocked'} ${client.name}`,
                )
              }
              className={btnPrimaryClass}
            >
              {client.status === 'blocked' ? 'Unblock Device' : 'Block Device'}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Status</p>
          <StatusLabel status={client.status} />
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Trust</p>
          <StatusLabel status={client.trustLevel} />
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Download / Upload</p>
          <p className="font-mono text-sm font-semibold tabular-nums">
            {formatDataMb(client.downloadMb)} / {formatDataMb(client.uploadMb)}
          </p>
        </Surface>
        <Surface className="p-4 space-y-1">
          <p className="text-xs text-slate-500">Session Duration</p>
          <p className="font-mono text-sm font-semibold tabular-nums">{formatUptime(client.connectedSeconds)}</p>
        </Surface>
      </div>

      <Surface className="p-5 space-y-3 text-xs">
        <h2 className="font-display text-sm font-semibold">Connection Metadata</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500">SSID</span>
            <span className="font-mono">{net?.ssid || client.networkId}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500">Access Point</span>
            <span className="font-mono">{ap?.name || client.accessPointId}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500">Signal</span>
            <span className="font-mono tabular-nums">{client.signalDbm || -52} dBm</span>
          </div>
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="text-slate-500">Speed Policy Limit</span>
            <span className="font-mono tabular-nums">{client.downloadLimitMbps}/{client.uploadLimitMbps} Mbps</span>
          </div>
        </div>
      </Surface>

      <Surface className="overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold">Device Action History</h2>
        </div>
        {history.length === 0 ? (
          <p className="p-5 text-xs text-slate-500">No recent actions recorded for this device.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((h) => (
              <div key={h.id} className="px-5 py-3 flex justify-between text-xs">
                <div>
                  <p className="font-medium">{h.action}</p>
                  <p className="text-slate-500">{h.details}</p>
                </div>
                <span className="font-mono text-slate-400 tabular-nums">{formatRelativeTime(h.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Surface>
    </div>
  );
}
