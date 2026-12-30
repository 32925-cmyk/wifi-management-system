import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, Search, Trash2, Wifi } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { slugId } from '../lib/format.ts';
import type { FrequencyBand, SecurityMode, WifiNetwork } from '../types/nexwave.ts';
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../components/ui/Primitives.tsx';

const networkSchema = z.object({
  name: z.string().min(2, 'Enter a network name').max(100),
  ssid: z.string().min(2, 'SSID must be at least 2 characters').max(64),
  siteId: z.string().min(1),
  securityMode: z.enum(['WPA3-Personal', 'WPA2/WPA3-Mixed', 'WPA2-Enterprise', 'Open-Portal']),
  passphraseHint: z.string().max(64).optional(),
  band: z.enum(['Dual-Band', '2.4 GHz', '5 GHz', '6 GHz Tri-Band']),
  vlanId: z.coerce.number().min(1).max(4094),
  downloadLimitMbps: z.coerce.number().min(1).max(10000),
  uploadLimitMbps: z.coerce.number().min(1).max(10000),
  isGuest: z.boolean(),
  enabled: z.boolean(),
});

type NetworkFormValues = z.infer<typeof networkSchema>;

export function NetworksPage() {
  const { networks, sites, clients, selectedSiteId, saveNetwork, deleteNetwork } = useData();
  const { permissions } = useAuth();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<WifiNetwork | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WifiNetwork | null>(null);

  const form = useForm<NetworkFormValues>({
    resolver: zodResolver(networkSchema) as never,
    defaultValues: {
      name: '',
      ssid: '',
      siteId: sites[0]?.id || 'site-hq',
      securityMode: 'WPA3-Personal',
      passphraseHint: '',
      band: 'Dual-Band',
      vlanId: 10,
      downloadLimitMbps: 300,
      uploadLimitMbps: 150,
      isGuest: false,
      enabled: true,
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return networks.filter((n) => {
      if (selectedSiteId !== 'all' && n.siteId !== selectedSiteId) return false;
      if (!q) return true;
      return n.name.toLowerCase().includes(q) || n.ssid.toLowerCase().includes(q) || n.securityMode.toLowerCase().includes(q);
    });
  }, [networks, search, selectedSiteId]);

  const openCreate = () => {
    setEditing(null);
    form.reset({
      name: '',
      ssid: '',
      siteId: selectedSiteId !== 'all' ? selectedSiteId : sites[0]?.id || 'site-hq',
      securityMode: 'WPA3-Personal',
      passphraseHint: '',
      band: 'Dual-Band',
      vlanId: 60,
      downloadLimitMbps: 300,
      uploadLimitMbps: 150,
      isGuest: false,
      enabled: true,
    });
    setModalOpen(true);
  };

  const openEdit = (n: WifiNetwork) => {
    setEditing(n);
    form.reset({
      name: n.name,
      ssid: n.ssid,
      siteId: n.siteId,
      securityMode: n.securityMode,
      passphraseHint: n.passphraseHint || '',
      band: n.band,
      vlanId: n.vlanId || 10,
      downloadLimitMbps: n.downloadLimitMbps || 300,
      uploadLimitMbps: n.uploadLimitMbps || 150,
      isGuest: Boolean(n.isGuest),
      enabled: n.enabled,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: NetworkFormValues) => {
    await saveNetwork({
      id: editing?.id || slugId('net'),
      ...values,
      securityMode: values.securityMode as SecurityMode,
      band: values.band as FrequencyBand,
      createdAt: editing?.createdAt || new Date().toISOString(),
    });
    setModalOpen(false);
  };

  const toggleEnabled = async (n: WifiNetwork) => {
    await saveNetwork({ ...n, enabled: !n.enabled });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Operations / Networks"
        title="WiFi Networks"
        description="Configure SSIDs, security modes, frequency bands, VLAN isolation, and default bandwidth policies."
        actions={
          <button
            onClick={openCreate}
            disabled={!permissions.canManageNetworks}
            title={!permissions.canManageNetworks ? 'Operator role has read-only access to SSIDs' : undefined}
            className={btnPrimaryClass}
          >
            <Plus className="w-4 h-4" />
            Create Network
          </button>
        }
      />

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by SSID, name, or security..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {filtered.length} networks
        </span>
      </div>

      {filtered.length === 0 ? (
        <Surface>
          <EmptyState
            icon={Wifi}
            title="No networks match your filter"
            description="Create a new WiFi SSID or adjust the current site selector."
            action={
              permissions.canManageNetworks ? (
                <button onClick={openCreate} className={btnPrimaryClass}>
                  Create Network
                </button>
              ) : undefined
            }
          />
        </Surface>
      ) : (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-medium px-5 py-3">SSID / Name</th>
                  <th className="text-left font-medium px-3 py-3">Site</th>
                  <th className="text-left font-medium px-3 py-3">Security & Band</th>
                  <th className="text-right font-medium px-3 py-3">VLAN</th>
                  <th className="text-right font-medium px-3 py-3">Policy Cap</th>
                  <th className="text-right font-medium px-3 py-3">Clients</th>
                  <th className="text-left font-medium px-3 py-3">State</th>
                  <th className="text-right font-medium px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((n) => {
                  const site = sites.find((s) => s.id === n.siteId);
                  const count = clients.filter((c) => c.networkId === n.id && c.status === 'connected').length;
                  return (
                    <tr key={n.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {n.ssid}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {n.name} {n.isGuest ? '· Guest portal' : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {site?.name || n.siteId}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        <div>{n.securityMode}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{n.band}</div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {n.vlanId || '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {n.downloadLimitMbps}/{n.uploadLimitMbps} Mbps
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums">
                        {count}
                      </td>
                      <td className="px-3 py-3">
                        <StatusLabel status={n.enabled ? 'active' : 'offline'} label={n.enabled ? 'Enabled' : 'Disabled'} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            disabled={!permissions.canManageNetworks}
                            onClick={() => void toggleEnabled(n)}
                            className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                          >
                            {n.enabled ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            disabled={!permissions.canManageNetworks}
                            onClick={() => openEdit(n)}
                            aria-label={`Edit ${n.ssid}`}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={!permissions.canDeleteDestructive}
                            onClick={() => setDeleteTarget(n)}
                            aria-label={`Delete ${n.ssid}`}
                            title={!permissions.canDeleteDestructive ? 'Super Admin required for deletion' : undefined}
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Network · ${editing.ssid}` : 'Create WiFi Network'}
        description="Configure SSID broadcast settings, encryption, and default client speed limits."
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Network Name</label>
              <input {...form.register('name')} className={inputClass} placeholder="e.g. Executive Office" />
              {form.formState.errors.name && <p className="text-[11px] text-[#FF5570] mt-1">{form.formState.errors.name.message}</p>}
            </div>
            <div>
              <label className={labelClass}>SSID</label>
              <input {...form.register('ssid')} className={`${inputClass} font-mono`} placeholder="NEXWAVE-EXEC" />
              {form.formState.errors.ssid && <p className="text-[11px] text-[#FF5570] mt-1">{form.formState.errors.ssid.message}</p>}
            </div>
            <div>
              <label className={labelClass}>Assigned Site</label>
              <select {...form.register('siteId')} className={inputClass}>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Security Mode</label>
              <select {...form.register('securityMode')} className={inputClass}>
                <option value="WPA3-Personal">WPA3-Personal</option>
                <option value="WPA2/WPA3-Mixed">WPA2/WPA3-Mixed</option>
                <option value="WPA2-Enterprise">WPA2-Enterprise</option>
                <option value="Open-Portal">Open-Portal</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Frequency Band</label>
              <select {...form.register('band')} className={inputClass}>
                <option value="Dual-Band">Dual-Band</option>
                <option value="2.4 GHz">2.4 GHz</option>
                <option value="5 GHz">5 GHz</option>
                <option value="6 GHz Tri-Band">6 GHz Tri-Band</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>VLAN ID</label>
              <input type="number" {...form.register('vlanId')} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Download Limit (Mbps)</label>
              <input type="number" {...form.register('downloadLimitMbps')} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Upload Limit (Mbps)</label>
              <input type="number" {...form.register('uploadLimitMbps')} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Credential Reference / Passphrase Hint</label>
            <input {...form.register('passphraseHint')} className={inputClass} placeholder="e.g. vault:corp-psk (secrets stored server-side)" />
          </div>
          <div className="flex items-center gap-6 pt-1 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...form.register('enabled')} className="accent-[#795BFF]" />
              <span>Enable SSID broadcast</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...form.register('isGuest')} className="accent-[#795BFF]" />
              <span>Guest captive network</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>{editing ? 'Save Changes' : 'Create Network'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void deleteNetwork(deleteTarget.id, deleteTarget.ssid);
            setDeleteTarget(null);
          }
        }}
        title="Delete WiFi Network"
        message={`Remove SSID "${deleteTarget?.ssid}"? Active clients associated with this network will lose configuration references.`}
      />
    </div>
  );
}
