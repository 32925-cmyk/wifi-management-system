import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { downloadCsv, formatCurrency, formatShortDate, slugId } from '../lib/format.ts';
import type { Customer, SubscriptionPlan } from '../types/nexwave.ts';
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

export function CustomersPage() {
  const { customers, sites, networks, plans, selectedSiteId, saveCustomer, deleteCustomer } = useData();
  const { permissions } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [siteId, setSiteId] = useState(sites[0]?.id || 'site-hq');
  const [networkId, setNetworkId] = useState(networks[0]?.id || 'net-corp-hq');
  const [planId, setPlanId] = useState(plans[0]?.id || 'plan-starter');
  const [status, setStatus] = useState<Customer['status']>('active');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (selectedSiteId !== 'all' && c.siteId !== selectedSiteId) return false;
      if (!q) return true;
      return c.fullName.toLowerCase().includes(q) || c.email.toLowerCase().includes(q);
    });
  }, [customers, search, selectedSiteId]);

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setAddress('');
    setSiteId(sites[0]?.id || 'site-hq');
    setNetworkId(networks[0]?.id || 'net-corp-hq');
    setPlanId(plans[0]?.id || 'plan-starter');
    setStatus('active');
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setFullName(c.fullName);
    setEmail(c.email);
    setPhone(c.phone || '');
    setAddress(c.address || '');
    setSiteId(c.siteId);
    setNetworkId(c.networkId || '');
    setPlanId(c.planId || '');
    setStatus(c.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCustomer({
      id: editing?.id || slugId('cust'),
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      siteId,
      networkId,
      planId,
      status,
      monthlyUsageGb: editing?.monthlyUsageGb ?? 0,
      registeredAt: editing?.registeredAt || new Date().toISOString(),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Customers"
        title="Customers"
        description="Manage subscriber profiles, assigned networks, plans, and monthly data consumption."
        actions={
          <button onClick={openCreate} disabled={!permissions.canManageCustomers} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" /> Add Customer
          </button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customer name or email..." className={`${inputClass} pl-9`} />
      </div>

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Customer</th>
                <th className="text-left font-medium px-3 py-3">Assigned Network</th>
                <th className="text-left font-medium px-3 py-3">Plan</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-right font-medium px-3 py-3">Monthly Usage</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-2.5">
                    <Link to={`/customers/${c.id}`} className="font-medium text-slate-900 dark:text-slate-100 hover:text-[#795BFF]">
                      {c.fullName}
                    </Link>
                    <div className="text-[11px] text-slate-400">{c.email}</div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {networks.find((n) => n.id === c.networkId)?.ssid || '—'}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                    {plans.find((p) => p.id === c.planId)?.name || '—'}
                  </td>
                  <td className="px-3 py-2.5"><StatusLabel status={c.status} /></td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">{(c.monthlyUsageGb || 0).toLocaleString()} GB</td>
                  <td className="px-5 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button disabled={!permissions.canManageCustomers} onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-40">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button disabled={!permissions.canDeleteDestructive} onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF5570] disabled:opacity-40">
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.fullName}` : 'Add Customer'}>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className={labelClass}>Full Name</label><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Email</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Phone</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} /></div>
            <div><label className={labelClass}>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as Customer['status'])} className={inputClass}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            <div><label className={labelClass}>Site</label>
              <select value={siteId} onChange={(e) => setSiteId(e.target.value)} className={inputClass}>
                {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Plan</label>
              <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={inputClass}>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (${p.priceUsd})</option>)}
              </select>
            </div>
          </div>
          <div><label className={labelClass}>Address</label><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} /></div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>Save Customer</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void deleteCustomer(deleteTarget.id, deleteTarget.fullName);
            setDeleteTarget(null);
          }
        }}
        title="Delete Customer"
        message={`Remove customer account "${deleteTarget?.fullName}"?`}
      />
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { customers, sites, plans, subscriptions, payments } = useData();
  const customer = customers.find((c) => c.id === id);

  if (!customer) {
    return (
      <Surface className="p-8 text-center space-y-3">
        <p className="text-sm font-medium">Customer not found.</p>
        <button onClick={() => navigate('/customers')} className={btnSecondaryClass}>Back to Customers</button>
      </Surface>
    );
  }

  const plan = plans.find((p) => p.id === customer.planId);
  const sub = subscriptions.find((s) => s.customerId === customer.id);
  const custPayments = payments.filter((p) => p.customerId === customer.id);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb={`Access & Commercial / Customers / ${customer.fullName}`}
        title={customer.fullName}
        description={`${customer.email} · ${customer.phone || 'No phone'} · ${customer.address || ''}`}
        actions={<button onClick={() => navigate('/customers')} className={btnSecondaryClass}><ArrowLeft className="w-4 h-4" /> Back</button>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface className="p-4"><p className="text-xs text-slate-500 mb-1">Status</p><StatusLabel status={customer.status} /></Surface>
        <Surface className="p-4"><p className="text-xs text-slate-500">Current Plan</p><p className="text-sm font-semibold mt-1">{plan?.name || '—'}</p></Surface>
        <Surface className="p-4"><p className="text-xs text-slate-500">Monthly Usage</p><p className="font-mono text-lg font-semibold tabular-nums mt-1">{(customer.monthlyUsageGb || 0).toLocaleString()} GB</p></Surface>
        <Surface className="p-4"><p className="text-xs text-slate-500">Site</p><p className="text-sm font-medium mt-1">{sites.find((s) => s.id === customer.siteId)?.name || customer.siteId}</p></Surface>
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Surface className="p-5 space-y-2 text-xs">
          <h2 className="font-display text-sm font-semibold mb-2">Subscription Summary</h2>
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800"><span className="text-slate-500">Status</span><StatusLabel status={sub?.status || 'active'} /></div>
          <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800"><span className="text-slate-500">Expires</span><span className="font-mono">{formatShortDate(sub?.expiresAt)}</span></div>
          <div className="flex justify-between py-2"><span className="text-slate-500">Auto-Renew</span><span>{sub?.autoRenew ? 'Enabled' : 'Disabled'}</span></div>
        </Surface>
        <Surface className="p-5 space-y-2 text-xs">
          <h2 className="font-display text-sm font-semibold mb-2">Recent Invoices</h2>
          {custPayments.length === 0 ? <p className="text-slate-500">No invoices yet.</p> : custPayments.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
              <span className="font-mono">{p.invoiceNumber}</span>
              <span className="font-mono tabular-nums">{formatCurrency(p.amountUsd)}</span>
              <StatusLabel status={p.status} />
            </div>
          ))}
        </Surface>
      </div>
    </div>
  );
}

export function PlansPage() {
  const { plans, savePlan, deletePlan } = useData();
  const { permissions } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [name, setName] = useState('');
  const [audience, setAudience] = useState('');
  const [dl, setDl] = useState(300);
  const [ul, setUl] = useState(150);
  const [quota, setQuota] = useState(2000);
  const [price, setPrice] = useState(99);

  const openCreate = () => {
    setEditing(null);
    setName(''); setAudience('For growing offices'); setDl(300); setUl(150); setQuota(2000); setPrice(99);
    setModalOpen(true);
  };
  const openEdit = (p: SubscriptionPlan) => {
    setEditing(p);
    setName(p.name); setAudience(p.targetAudience || ''); setDl(p.downloadMbps); setUl(p.uploadMbps); setQuota(p.monthlyQuotaGb || 1000); setPrice(p.priceUsd);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePlan({
      id: editing?.id || slugId('plan'),
      name: name.trim(),
      targetAudience: audience.trim(),
      downloadMbps: Number(dl),
      uploadMbps: Number(ul),
      monthlyQuotaGb: Number(quota),
      durationDays: 30,
      priceUsd: Number(price),
      active: true,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Subscription Plans"
        title="Subscription Plans"
        description="Define bandwidth speeds, monthly data quotas, billing cadence, and pricing tiers."
        actions={
          <button onClick={openCreate} disabled={!permissions.canManagePlans} className={btnPrimaryClass}>
            <Plus className="w-4 h-4" /> Create Plan
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {plans.map((p) => (
          <Surface key={p.id} className="p-5 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <p className="text-xs text-slate-500">{p.targetAudience || 'Commercial WiFi tier'}</p>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">{p.name}</h3>
              <div className="pt-1 font-mono tabular-nums">
                <span className="text-3xl font-bold text-slate-900 dark:text-white">${p.priceUsd}</span>
                <span className="text-xs text-slate-500"> / 30 days</span>
              </div>
            </div>
            <div className="space-y-2 text-xs border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="flex justify-between"><span className="text-slate-500">Download</span><span className="font-mono tabular-nums">{p.downloadMbps} Mbps</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Upload</span><span className="font-mono tabular-nums">{p.uploadMbps} Mbps</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Monthly Quota</span><span className="font-mono tabular-nums">{(p.monthlyQuotaGb || 0).toLocaleString()} GB</span></div>
            </div>
            <div className="flex gap-2">
              <button disabled={!permissions.canManagePlans} onClick={() => openEdit(p)} className={`${btnSecondaryClass} flex-1`}>Edit</button>
              <button disabled={!permissions.canDeleteDestructive} onClick={() => void deletePlan(p.id, p.name)} className={`${btnSecondaryClass} px-3 text-[#FF5570]`}>
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </Surface>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.name}` : 'Create Subscription Plan'}>
        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <div><label className={labelClass}>Plan Name</label><input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></div>
          <div><label className={labelClass}>Target Audience</label><input value={audience} onChange={(e) => setAudience(e.target.value)} className={inputClass} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={labelClass}>Download (Mbps)</label><input type="number" value={dl} onChange={(e) => setDl(Number(e.target.value))} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Upload (Mbps)</label><input type="number" value={ul} onChange={(e) => setUl(Number(e.target.value))} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Monthly Quota (GB)</label><input type="number" value={quota} onChange={(e) => setQuota(Number(e.target.value))} className={`${inputClass} font-mono`} /></div>
            <div><label className={labelClass}>Price (USD)</label><input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className={`${inputClass} font-mono`} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnPrimaryClass}>Save Plan</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function SubscriptionsPage() {
  const { subscriptions, customers, plans, updateSubscription } = useData();
  const { permissions } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Subscriptions"
        title="Subscriptions"
        description="Track renewals, expiry dates, suspensions, and plan assignments."
      />
      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Customer</th>
                <th className="text-left font-medium px-3 py-3">Plan</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-right font-medium px-3 py-3">Expires</th>
                <th className="text-center font-medium px-3 py-3">Auto-Renew</th>
                <th className="text-right font-medium px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {subscriptions.map((s) => {
                const cust = customers.find((c) => c.id === s.customerId);
                const plan = plans.find((p) => p.id === s.planId);
                return (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-2.5 font-medium">{cust?.fullName || s.customerId}</td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{plan?.name || s.planId}</td>
                    <td className="px-3 py-2.5"><StatusLabel status={s.status} /></td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-500">{formatShortDate(s.expiresAt)}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500">{s.autoRenew ? 'On' : 'Off'}</td>
                    <td className="px-5 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          disabled={!permissions.canManageCustomers}
                          onClick={() =>
                            void updateSubscription(
                              s.id,
                              { status: 'active', expiresAt: new Date(Date.now() + 30 * 86400_000).toISOString() },
                              'subscription.renew',
                              `Renewed ${cust?.fullName || s.id} for 30 days`,
                            )
                          }
                          className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                        >
                          <RefreshCw className="w-3 h-3" /> Renew
                        </button>
                        <button
                          disabled={!permissions.canManageCustomers}
                          onClick={() =>
                            void updateSubscription(
                              s.id,
                              { status: s.status === 'suspended' ? 'active' : 'suspended' },
                              s.status === 'suspended' ? 'subscription.resume' : 'subscription.suspend',
                              `${s.status === 'suspended' ? 'Reactivated' : 'Suspended'} ${cust?.fullName || s.id}`,
                            )
                          }
                          className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                        >
                          {s.status === 'suspended' ? 'Activate' : 'Suspend'}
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
    </div>
  );
}

export function BillingPage() {
  const { payments, customers, savePayment, toast } = useData();
  const { permissions } = useAuth();

  const totals = useMemo(() => {
    const paid = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amountUsd, 0);
    const pending = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amountUsd, 0);
    const overdue = payments.filter((p) => p.status === 'overdue').reduce((s, p) => s + p.amountUsd, 0);
    return { paid, pending, overdue };
  }, [payments]);

  const handleExport = () => {
    downloadCsv(
      'nexwave-billing.csv',
      ['Invoice', 'Customer', 'Plan', 'Amount USD', 'Status', 'Method', 'Issued'],
      payments.map((p) => [
        p.invoiceNumber,
        customers.find((c) => c.id === p.customerId)?.fullName || p.customerId,
        p.planName || '',
        p.amountUsd,
        p.status,
        p.method || '',
        p.issuedAt,
      ]),
    );
    toast('Exported billing ledger CSV');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumb="Access & Commercial / Billing"
        title="Billing & Invoices"
        description="Monitor collected revenue, pending balances, and overdue subscriber invoices."
        actions={<button onClick={handleExport} className={btnSecondaryClass}><Download className="w-4 h-4" /> Export CSV</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Surface className="p-4"><p className="text-xs text-slate-500">Collected Revenue</p><p className="font-mono text-2xl font-semibold text-[#28D7A0] tabular-nums mt-1">{formatCurrency(totals.paid)}</p></Surface>
        <Surface className="p-4"><p className="text-xs text-slate-500">Pending Invoices</p><p className="font-mono text-2xl font-semibold text-[#FFB547] tabular-nums mt-1">{formatCurrency(totals.pending)}</p></Surface>
        <Surface className="p-4"><p className="text-xs text-slate-500">Overdue Balance</p><p className="font-mono text-2xl font-semibold text-[#FF5570] tabular-nums mt-1">{formatCurrency(totals.overdue)}</p></Surface>
      </div>

      <Surface className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1326]/70 text-slate-500">
              <tr>
                <th className="text-left font-medium px-5 py-3">Invoice</th>
                <th className="text-left font-medium px-3 py-3">Customer</th>
                <th className="text-left font-medium px-3 py-3">Plan</th>
                <th className="text-right font-medium px-3 py-3">Amount</th>
                <th className="text-left font-medium px-3 py-3">Method</th>
                <th className="text-left font-medium px-3 py-3">Status</th>
                <th className="text-right font-medium px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-5 py-2.5 font-mono font-medium">{p.invoiceNumber}</td>
                  <td className="px-3 py-2.5">{customers.find((c) => c.id === p.customerId)?.fullName || p.customerId}</td>
                  <td className="px-3 py-2.5 text-slate-500">{p.planName || '—'}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">{formatCurrency(p.amountUsd)}</td>
                  <td className="px-3 py-2.5 text-slate-500">{p.method || '—'}</td>
                  <td className="px-3 py-2.5"><StatusLabel status={p.status} /></td>
                  <td className="px-5 py-2.5 text-right">
                    {p.status !== 'paid' ? (
                      <button
                        disabled={!permissions.canManageBilling}
                        onClick={() => void savePayment({ ...p, status: 'paid', paidAt: new Date().toISOString() })}
                        className={`${btnSecondaryClass} px-2.5 py-1 text-[11px]`}
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#28D7A0]" /> Mark Paid
                      </button>
                    ) : (
                      <span className="text-slate-400 font-mono text-[11px]">{formatShortDate(p.paidAt)}</span>
                    )}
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
