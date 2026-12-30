import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  CreditCard,
  Gauge,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Radio,
  Router,
  Search,
  Settings,
  Shield,
  Sun,
  Ticket,
  Users,
  Wifi,
  Workflow,
  X,
  Layers,
  Repeat,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useData } from '../../context/DataContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import { ROLE_LABELS, type UserRole } from '../../types/nexwave.ts';
import { Modal, SeverityLabel, btnPrimaryClass } from '../ui/Primitives.tsx';
import { formatRelativeTime } from '../../lib/format.ts';

interface NavGroup {
  label: string;
  items: Array<{
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
      { label: 'Networks', to: '/networks', icon: Wifi },
      { label: 'Routers & Devices', to: '/routers', icon: Router },
      { label: 'Connected Clients', to: '/clients', icon: Radio },
      { label: 'Bandwidth', to: '/bandwidth', icon: Gauge },
      { label: 'Topology', to: '/topology', icon: Workflow },
    ],
  },
  {
    label: 'Insights & Security',
    items: [
      { label: 'Analytics', to: '/analytics', icon: BarChart3 },
      { label: 'Network Security', to: '/security', icon: Shield },
      { label: 'Notifications', to: '/notifications', icon: Bell },
      { label: 'Audit Logs', to: '/audit-logs', icon: ClipboardList },
    ],
  },
  {
    label: 'Access & Commercial',
    items: [
      { label: 'Guest WiFi', to: '/guest-wifi', icon: Network },
      { label: 'Vouchers', to: '/vouchers', icon: Ticket },
      { label: 'Customers', to: '/customers', icon: Users },
      { label: 'Plans', to: '/plans', icon: Layers },
      { label: 'Subscriptions', to: '/subscriptions', icon: Repeat },
      { label: 'Billing', to: '/billing', icon: CreditCard },
    ],
  },
  {
    label: 'System',
    items: [{ label: 'Settings', to: '/settings', icon: Settings }],
  },
];

function NexwaveMark() {
  return (
    <Link to="/dashboard" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#795BFF" />
        <path
          d="M7.5 18.5C11.2 12.8 14.5 22 18.3 13.5C20.2 9.2 22.8 14.2 24.5 17.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24.5" cy="17.5" r="2.2" fill="#16C7D9" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
        NEXWAVE
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, isDemoPreview, activeRole, switchDemoRole, signOutUser } = useAuth();
  const {
    sites,
    selectedSiteId,
    setSelectedSiteId,
    wsConnected,
    notifications,
    markNotificationRead,
    networks,
    routers,
    clients,
    customers,
    needsSeed,
    seeding,
    initializeDemoWorkspace,
  } = useData();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return [
        { group: 'Quick Jump', label: 'Network Operations Dashboard', sub: '/dashboard', to: '/dashboard' },
        { group: 'Quick Jump', label: 'Interactive Network Topology', sub: '/topology', to: '/topology' },
        { group: 'Quick Jump', label: 'Connected Clients', sub: '/clients', to: '/clients' },
        { group: 'Quick Jump', label: 'Guest WiFi Vouchers', sub: '/vouchers', to: '/vouchers' },
      ];
    }
    const items: Array<{ group: string; label: string; sub: string; to: string }> = [];
    for (const n of networks) {
      if (n.ssid.toLowerCase().includes(q) || n.name.toLowerCase().includes(q)) {
        items.push({ group: 'Networks', label: n.ssid, sub: n.name, to: '/networks' });
      }
    }
    for (const r of routers) {
      if (r.name.toLowerCase().includes(q) || r.ipAddress.toLowerCase().includes(q) || r.model.toLowerCase().includes(q)) {
        items.push({ group: 'Routers', label: r.name, sub: `${r.model} · ${r.ipAddress}`, to: `/routers/${r.id}` });
      }
    }
    for (const c of clients) {
      if (c.name.toLowerCase().includes(q) || c.macAddress.toLowerCase().includes(q) || (c.ipAddress || '').includes(q)) {
        items.push({ group: 'Clients', label: c.name, sub: c.macAddress, to: `/clients/${c.id}` });
      }
    }
    for (const cu of customers) {
      if (cu.fullName.toLowerCase().includes(q) || cu.email.toLowerCase().includes(q)) {
        items.push({ group: 'Customers', label: cu.fullName, sub: cu.email, to: `/customers/${cu.id}` });
      }
    }
    return items.slice(0, 12);
  }, [clients, customers, networks, routers, searchQuery]);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0D1326] border-r border-slate-200/80 dark:border-slate-800/80">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 shrink-0">
        <NexwaveMark />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {group.label}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#795BFF]/12 text-[#795BFF] dark:bg-[#795BFF]/18 dark:text-[#A894FF]'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.to === '/notifications' && unreadCount > 0 && (
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-[#FF5570]">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200/70 dark:border-slate-800/70 space-y-2 shrink-0">
        <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#151D32] text-xs space-y-1">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300 font-medium">
            <span>Simulation Provider</span>
            <span className={wsConnected ? 'text-[#28D7A0]' : 'text-[#FFB547]'}>
              {wsConnected ? 'Live' : 'Syncing'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isDemoPreview ? 'Preview session' : 'Cloud persisted'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6FB] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-slate-950/65"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-64 max-w-[82vw] h-full"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 px-4 lg:px-6 bg-white/90 dark:bg-[#0D1326]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 h-9 px-3 rounded-lg bg-slate-100/80 dark:bg-[#151D32] border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors w-40 sm:w-64"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Search devices, SSIDs...</span>
              <kbd className="hidden sm:inline ml-auto font-mono text-[10px] text-slate-400">
                Ctrl K
              </kbd>
            </button>

            <div className="hidden md:flex items-center gap-1.5 text-xs">
              <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                aria-label="Select site"
                className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer pr-1 max-w-[160px] truncate"
              >
                <option value="all" className="bg-white dark:bg-[#151D32]">All Sites ({sites.length})</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id} className="bg-white dark:bg-[#151D32]">
                    {site.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Telemetry Connection Telemetry */}
            <div
              className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap"
              title="Real-time WebSocket stream status"
            >
              <Activity className={`w-3.5 h-3.5 ${wsConnected ? 'text-[#28D7A0]' : 'text-[#FFB547]'}`} />
              <span>{wsConnected ? 'Stream connected' : 'Reconnecting'}</span>
            </div>

            {/* Demo Role Switcher */}
            <select
              value={activeRole}
              onChange={(e) => void switchDemoRole(e.target.value as UserRole)}
              aria-label="Demo role switcher"
              title="Switch active demo role to test RBAC permissions"
              className="hidden sm:block h-8 px-2.5 rounded-lg bg-slate-100/90 dark:bg-[#151D32] border border-slate-200/80 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="SUPER_ADMIN" className="bg-white dark:bg-[#151D32]">Role: Super Admin</option>
              <option value="ADMIN" className="bg-white dark:bg-[#151D32]">Role: Admin</option>
              <option value="OPERATOR" className="bg-white dark:bg-[#151D32]">Role: Operator</option>
            </select>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5570]" />
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] z-50 bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                      <span className="font-display text-xs font-semibold">Notifications</span>
                      <Link
                        to="/notifications"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#795BFF] hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.slice(0, 5).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => void markNotificationRead(n.id, true)}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors space-y-1 ${
                            n.read ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <SeverityLabel severity={n.severity} />
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-100">{n.title}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={() => setHelpOpen(true)}
              aria-label="Help center"
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <img
                  src={profile?.photoUrl || '/src/assets/images/avatar_admin_user_1798639994320.jpg'}
                  alt={profile?.displayName || 'Administrator'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover bg-slate-200 dark:bg-slate-700"
                />
                <span className="hidden md:block text-xs font-medium max-w-[110px] truncate">
                  {profile?.displayName || 'Admin'}
                </span>
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 z-50 bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 space-y-1">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {profile?.displayName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {profile?.email}
                      </p>
                      <p className="text-[11px] text-[#795BFF] mt-0.5 font-medium">
                        {ROLE_LABELS[activeRole]} {isDemoPreview ? '· Preview' : ''}
                      </p>
                    </div>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Workspace Settings
                    </Link>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        void signOutUser().then(() => navigate('/login'));
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-[#D62849] dark:text-[#FF5570] hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {needsSeed ? (
            <div className="max-w-lg mx-auto my-12 bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#795BFF]/15 text-[#795BFF] flex items-center justify-center">
                <Wifi className="w-6 h-6" />
              </div>
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                Initialize your NEXWAVE workspace
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Load the realistic starter environment into your private cloud workspace: 3 sites, 5 routers,
                8 access points, 30 connected devices, 15 customers, 4 plans, 10 QR vouchers, alerts, and 30 days of telemetry.
              </p>
              <button
                onClick={() => void initializeDemoWorkspace()}
                disabled={seeding}
                className={btnPrimaryClass}
              >
                {seeding ? 'Seeding workspace...' : 'Load Demo Environment'}
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Global Search"
        description="Jump directly to any SSID, router, connected device, or customer."
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, IP, MAC, or SSID..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#795BFF]/40"
            />
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No matching records found.</p>
            ) : (
              searchResults.map((res, i) => (
                <button
                  key={`${res.to}-${i}`}
                  onClick={() => {
                    navigate(res.to);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {res.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                      {res.sub}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">{res.group}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* Help Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="NEXWAVE Help Center"
        description="Quick reference for simulation telemetry, roles, and hardware adapters."
      >
        <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="space-y-1">
            <h4 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              Simulated Telemetry & Demo Provider
            </h4>
            <p>
              Bandwidth charts and router CPU/memory metrics stream live over WebSockets from the built-in
              Simulation Provider. Physical router adapters (MikroTik, Omada, UniFi) report their unconfigured
              status honestly until server-side credentials are added.
            </p>
          </div>
          <div className="space-y-1">
            <h4 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              Testing Role-Based Access
            </h4>
            <p>
              Use the Role selector in the top header to switch between Super Admin, Admin, and Operator.
              Restricted actions display clear permission boundaries and disable destructive controls automatically.
            </p>
          </div>
          <div className="space-y-1">
            <h4 className="font-display font-semibold text-slate-900 dark:text-slate-100">
              Keyboard Shortcut
            </h4>
            <p>
              Press <span className="font-mono">Ctrl + K</span> (or <span className="font-mono">Cmd + K</span>)
              anywhere to jump quickly between routers, clients, SSIDs, and customer accounts.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
