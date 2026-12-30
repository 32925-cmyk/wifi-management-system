import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Plus, Printer, QrCode, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { formatShortDate, generateVoucherCode, slugId } from '../lib/format.ts';
import type { Voucher } from '../types/nexwave.ts';
import {
  ConfirmDialog,
  Modal,
  PageHeader,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../components/ui/Primitives.tsx';

export function GuestWifiPage() {
  const { workspace, networks, updateWorkspace } = useData();
  const { permissions } = useAuth();
  const [title, setTitle] = useState(workspace?.guestPortalTitle || 'NEXWAVE Guest High-Speed WiFi');
  const [terms, setTerms] = useState(workspace?.guestPortalTerms || '');
  const [sessionMin, setSessionMin] = useState(workspace?.guestPortalSessionMinutes || 240);
  const [enabled, setEnabled] = useState(workspace?.guestPortalEnabled ?? true);

  useEffect(() => {
    if (!workspace) return;
    setTitle(workspace.guestPortalTitle);
    setTerms(workspace.guestPortalTerms);
    setSessionMin(workspace.guestPortalSessionMinutes);
    setEnabled(workspace.guestPortalEnabled);
  }, [workspace]);

  const guestNetworks = networks.filter((n) => n.isGuest || n.securityMode === 'Open-Portal');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateWorkspace({
      guestPortalTitle: title,
      guestPortalTerms: terms,
      guestPortalSessionMinutes: Number(sessionMin),
      guestPortalEnabled: enabled,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Guest WiFi"
        title="Guest WiFi Portal"
        description="Configure captive portal branding, session duration, terms of access, and linked guest SSIDs."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Surface className="lg:col-span-2 p-6">
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <label className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#0B1020] text-xs cursor-pointer">
              <span className="font-medium">Enable Captive Guest Portal</span>
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                disabled={!permissions.canManageNetworks}
                className="accent-[#795BFF]"
              />
            </label>
            <div>
              <label className={labelClass}>Portal Heading</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Default Session Duration (minutes)</label>
              <input type="number" min={5} max={10080} value={sessionMin} onChange={(e) => setSessionMin(Number(e.target.value))} className={`${inputClass} font-mono max-w-xs`} />
            </div>
            <div>
              <label className={labelClass}>Acceptable Use Terms</label>
              <textarea rows={4} value={terms} onChange={(e) => setTerms(e.target.value)} className={inputClass} />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={!permissions.canManageNetworks} className={btnPrimaryClass}>
                Save Portal Configuration
              </button>
            </div>
          </form>
        </Surface>

        {/* Live Preview */}
        <Surface className="p-6 flex flex-col justify-between bg-[#0B1020] text-slate-100 border-slate-800">
          <div className="space-y-4">
            <p className="text-[11px] text-[#16C7D9] font-medium">Captive Portal Preview</p>
            <div className="p-5 rounded-xl bg-[#151D32] border border-slate-700/80 space-y-3 text-center">
              <h3 className="font-display text-base font-bold text-white">{title || 'Guest WiFi'}</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">{terms.slice(0, 140)}...</p>
              <div className="px-3 py-2 rounded-lg bg-[#0B1020] border border-slate-700 font-mono text-xs text-slate-400">
                NXW-XXXX-XXXX
              </div>
              <div className="w-full py-2 rounded-lg bg-[#795BFF] text-xs font-semibold text-white">
                Connect ({sessionMin} min)
              </div>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-slate-800 space-y-1.5 text-xs">
            <p className="text-slate-400">Linked Guest SSIDs</p>
            {guestNetworks.length === 0 ? (
              <p className="text-slate-500">No guest networks configured.</p>
            ) : (
              guestNetworks.map((n) => (
                <div key={n.id} className="flex justify-between font-mono text-[11px]">
                  <span className="text-white">{n.ssid}</span>
                  <span className="text-[#28D7A0]">{n.downloadLimitMbps}M cap</span>
                </div>
              ))
            )}
          </div>
        </Surface>
      </div>
    </div>
  );
}

export function VouchersPage() {
  const { vouchers, sites, networks, createVoucher, updateVoucher, deleteVoucher } = useData();
  const { permissions } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [qrVoucher, setQrVoucher] = useState<Voucher | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Voucher | null>(null);

  const [label, setLabel] = useState('Visitor Pass');
  const [durationHours, setDurationHours] = useState(24);
  const [dataLimitGb, setDataLimitGb] = useState(10);
  const [speedLimitMbps, setSpeedLimitMbps] = useState(100);
  const [siteId, setSiteId] = useState(sites[0]?.id || 'site-hq');
  const [networkId, setNetworkId] = useState(networks.find((n) => n.isGuest)?.id || networks[0]?.id || 'net-guest-hq');

  useEffect(() => {
    if (!qrVoucher) {
      setQrDataUrl('');
      return;
    }
    const ssid = networks.find((n) => n.id === qrVoucher.networkId)?.ssid || 'NEXWAVE-GUEST';
    const payload = `WIFI:T:nopass;S:${ssid};;NEXWAVE:${qrVoucher.code}`;
    QRCode.toDataURL(payload, { width: 220, margin: 1, color: { dark: '#0B1020', light: '#FFFFFF' } })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [networks, qrVoucher]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const expires = new Date(Date.now() + Math.max(durationHours, 24) * 3600_000 * 3).toISOString();
    await createVoucher({
      id: slugId('vch'),
      siteId,
      networkId,
      code: generateVoucherCode(),
      label: label.trim() || 'Guest Voucher',
      durationHours: Number(durationHours),
      dataLimitGb: Number(dataLimitGb),
      usedGb: 0,
      speedLimitMbps: Number(speedLimitMbps),
      status: 'unused',
      expiresAt: expires,
      createdAt: new Date().toISOString(),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Vouchers"
        title="Guest WiFi Vouchers"
        description="Generate unique access codes with time/data caps and printable QR code cards."
        actions={
          <button
            onClick={() => setModalOpen(true)}
            disabled={!permissions.canManageVouchers}
            className={btnPrimaryClass}
          >
            <Plus className="w-4 h-4" /> Generate Voucher
          </button>
        }
      />

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Voucher Code</th>
                <th className="text-left font-medium px-3 py-3">Label</th>
                <th className="text-right font-medium px-3 py-3">Duration</th>
                <th className="text-right font-medium px-3 py-3">Data Cap</th>
                <th className="text-right font-medium px-3 py-3">Speed</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-right font-medium px-3 py-3">Expires</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {vouchers.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-2.5 font-mono font-semibold text-[#795BFF] dark:text-[#A894FF] whitespace-nowrap">
                    {v.code}
                  </td>
                  <td className="px-3 py-2.5 text-slate-800 dark:text-slate-100">{v.label || 'Guest Pass'}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{v.durationHours}h</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    {(v.usedGb || 0).toFixed(1)}/{v.dataLimitGb} GB
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{v.speedLimitMbps || 50}M</td>
                  <td className="px-3 py-2.5"><StatusLabel status={v.status} /></td>
                  <td className="px-3 py-2.5 text-right font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {formatShortDate(v.expiresAt)}
                  </td>
                  <td className="px-5 py-2.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setQrVoucher(v)}
                        className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                      >
                        <QrCode className="w-3.5 h-3.5" /> QR
                      </button>
                      <button
                        disabled={!permissions.canManageVouchers}
                        onClick={() =>
                          void updateVoucher(
                            v.id,
                            { status: v.status === 'suspended' ? 'active' : 'suspended' },
                            v.status === 'suspended' ? 'voucher.activate' : 'voucher.suspend',
                          )
                        }
                        className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                      >
                        {v.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </button>
                      <button
                        disabled={!permissions.canDeleteDestructive}
                        onClick={() => setDeleteTarget(v)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF5570] disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Generate Guest Voucher">
        <form onSubmit={(e) => void handleGenerate(e)} className="space-y-4">
          <div>
            <label className={labelClass}>Label / Recipient</label>
            <input value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Site</label>
              <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={inputClass}>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Network SSID</label>
              <select value={networkId} onChange={(e) => setNetworkId(e.target.value)} className={inputClass}>
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>{n.ssid}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Duration (Hours)</label>
              <input type="number" min={1} max={720} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
            <div>
              <label className={labelClass}>Data Limit (GB)</label>
              <input type="number" min={1} max={1000} value={dataLimitGb} onChange={(e) => setDataLimitGb(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
            <div className="col-span-2">
              <label className={labelClass}>Speed Limit (Mbps)</label>
              <input type="number" min={1} max={1000} value={speedLimitMbps} onChange={(e) => setSpeedLimitMbps(Number(e.target.value))} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>Create Voucher</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(qrVoucher)}
        onClose={() => setQrVoucher(null)}
        title="Printable Guest WiFi Voucher"
        maxWidth="max-w-sm"
      >
        {qrVoucher && (
          <div className="space-y-4">
            <div className="p-6 rounded-xl bg-white text-slate-900 border border-slate-200 text-center space-y-3 print-surface">
              <p className="font-display text-lg font-bold tracking-tight">NEXWAVE Guest Pass</p>
              <p className="text-xs text-slate-500">{qrVoucher.label}</p>
              {qrDataUrl && (
                <img src={qrDataUrl} alt={`QR code for ${qrVoucher.code}`} className="w-44 h-44 mx-auto" />
              )}
              <div className="font-mono text-lg font-bold tracking-wider py-2 px-3 rounded-lg bg-slate-100">
                {qrVoucher.code}
              </div>
              <p className="text-[11px] text-slate-600 tabular-nums">
                {qrVoucher.durationHours}h access · {qrVoucher.dataLimitGb} GB cap · {qrVoucher.speedLimitMbps || 50} Mbps
              </p>
              <p className="text-[11px] text-slate-400">Expires {formatShortDate(qrVoucher.expiresAt)}</p>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <button onClick={() => setQrVoucher(null)} className={btnSecondaryClass}>Close</button>
              <button onClick={() => window.print()} className={btnPrimaryClass}>
                <Printer className="w-4 h-4" /> Print Card
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void deleteVoucher(deleteTarget.id, deleteTarget.code);
            setDeleteTarget(null);
          }
        }}
        title="Delete Voucher"
        message={`Revoke and delete voucher ${deleteTarget?.code}?`}
      />
    </div>
  );
}
