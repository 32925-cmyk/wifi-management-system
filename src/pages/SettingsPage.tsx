import React, { useEffect, useState } from 'react';
import { Building2, Plug, RefreshCw, ShieldCheck } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { slugId } from '../lib/format.ts';
import { ROLE_LABELS, ROLE_PERMISSIONS, type ProviderType } from '../types/nexwave.ts';
import {
  PageHeader,
  StatusLabel,
  Surface,
  btnPrimaryClass,
  btnSecondaryClass,
  inputClass,
  labelClass,
} from '../components/ui/Primitives.tsx';

export function SettingsPage() {
  const { workspace, sites, integrations, updateWorkspace, saveSite, updateIntegration, toast } = useData();
  const { permissions, activeRole, switchDemoRole } = useAuth();
  const [orgName, setOrgName] = useState(workspace?.name || '');
  const [siteName, setSiteName] = useState('');
  const [siteCity, setSiteCity] = useState('');
  const [testingType, setTestingType] = useState<string | null>(null);

  useEffect(() => {
    if (workspace) setOrgName(workspace.name);
  }, [workspace]);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    await updateWorkspace({ name: orgName.trim() });
  };

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName.trim() || !siteCity.trim()) return;
    await saveSite({
      id: slugId('site'),
      name: siteName.trim(),
      city: siteCity.trim(),
      address: `${siteCity.trim()} Campus`,
      timezone: 'UTC',
      status: 'online',
      createdAt: new Date().toISOString(),
    });
    setSiteName('');
    setSiteCity('');
  };

  const testProvider = async (type: ProviderType, id: string) => {
    setTestingType(type);
    try {
      const res = await fetch(`/api/providers/${type}/test`, { method: 'POST' });
      const data = (await res.json()) as { connected?: boolean; message?: string; checkedAt?: string };
      await updateIntegration(id, {
        status: data.connected ? 'active' : 'not_configured',
        lastCheckedAt: data.checkedAt || new Date().toISOString(),
      });
      toast(data.message || 'Check completed', data.connected ? 'success' : 'info');
    } catch {
      toast('Unable to contact provider test endpoint.', 'error');
    } finally {
      setTestingType(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="System / Settings"
        title="Workspace & Integration Settings"
        description="Manage organization profile, sites, hardware controller adapters, and role permissions."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Surface className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#795BFF]" />
            <h2 className="font-display text-sm font-semibold">Organization Profile</h2>
          </div>
          <form onSubmit={(e) => void handleSaveOrg(e)} className="space-y-3">
            <div>
              <label className={labelClass}>Workspace Name</label>
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} disabled={!permissions.canManageSettings} className={inputClass} />
            </div>
            <button type="submit" disabled={!permissions.canManageSettings} className={btnPrimaryClass}>
              Save Workspace
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="font-display text-xs font-semibold text-slate-600 dark:text-slate-300">
              Managed Sites ({sites.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {sites.map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-slate-900 dark:text-slate-100">{s.name}</span>
                    <span className="text-slate-400"> · {s.city}</span>
                  </div>
                  <StatusLabel status={s.status} />
                </div>
              ))}
            </div>
            <form onSubmit={(e) => void handleAddSite(e)} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
              <input value={siteName} onChange={(e) => setSiteName(e.target.value)} placeholder="New site name" disabled={!permissions.canManageSettings} className={inputClass} />
              <input value={siteCity} onChange={(e) => setSiteCity(e.target.value)} placeholder="City" disabled={!permissions.canManageSettings} className={inputClass} />
              <button type="submit" disabled={!permissions.canManageSettings} className={btnSecondaryClass}>Add Site</button>
            </form>
          </div>
        </Surface>

        <Surface className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#795BFF]" />
              <h2 className="font-display text-sm font-semibold">Role Permissions Matrix</h2>
            </div>
            <select
              value={activeRole}
              onChange={(e) => void switchDemoRole(e.target.value as typeof activeRole)}
              className={`${inputClass} w-auto py-1 text-xs`}
            >
              <option value="SUPER_ADMIN">Super Admin</option>
              <option value="ADMIN">Admin</option>
              <option value="OPERATOR">Operator</option>
            </select>
          </div>
          <p className="text-xs text-slate-500">
            Active lens: <span className="font-medium text-slate-900 dark:text-slate-100">{ROLE_LABELS[activeRole]}</span>
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {Object.entries(ROLE_PERMISSIONS[activeRole]).map(([perm, allowed]) => (
              <div key={perm} className="py-2 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300 capitalize">
                  {perm.replace(/^can/, '').replace(/([A-Z])/g, ' $1').trim()}
                </span>
                <StatusLabel status={allowed ? 'active' : 'offline'} label={allowed ? 'Allowed' : 'Restricted'} />
              </div>
            ))}
          </div>
        </Surface>
      </div>

      {/* Hardware Integration Provider Adapters */}
      <Surface className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Plug className="w-4 h-4 text-[#16C7D9]" />
          <h2 className="font-display text-sm font-semibold">Hardware Controller Providers</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Router credentials are never stored in or exposed to the browser. Unconfigured vendor adapters report their honest server-side state until environment variables are supplied.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((intg) => (
            <div key={intg.id} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1020] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {intg.displayName}
                  </span>
                  <StatusLabel status={intg.status} />
                </div>
                <p className="text-[11px] font-mono text-slate-500">{intg.endpointHost || 'Not assigned'}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{intg.notes}</p>
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => void testProvider(intg.providerType, intg.id)}
                  disabled={testingType === intg.providerType}
                  className={btnSecondaryClass}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingType === intg.providerType ? 'animate-spin' : ''}`} />
                  Test Adapter
                </button>
              </div>
            </div>
          ))}
        </div>
      </Surface>
    </div>
  );
}
