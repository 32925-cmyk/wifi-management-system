import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { DataProvider } from './context/DataContext.tsx';
import { AppShell } from './components/layout/AppShell.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { NetworksPage } from './pages/NetworksPage.tsx';
import { RouterDetailPage, RoutersPage } from './pages/RoutersPage.tsx';
import { ClientDetailPage, ClientsPage } from './pages/ClientsPage.tsx';
import { BandwidthPage } from './pages/BandwidthPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { TopologyPage } from './pages/TopologyPage.tsx';
import { AuditLogsPage, NotificationsPage, SecurityPage } from './pages/SecurityPages.tsx';
import { GuestWifiPage, VouchersPage } from './pages/GuestVouchersPages.tsx';
import {
  BillingPage,
  CustomerDetailPage,
  CustomersPage,
  PlansPage,
  SubscriptionsPage,
} from './pages/CommercialPages.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { btnPrimaryClass } from './components/ui/Primitives.tsx';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { authReady, profile } = useAuth();
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1020] text-slate-300 text-sm">
        Loading NEXWAVE...
      </div>
    );
  }
  if (!profile) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
      <p className="font-mono text-sm text-[#795BFF]">404</p>
      <h1 className="font-display text-2xl font-bold">Page not found</h1>
      <p className="text-sm text-slate-500 max-w-sm">
        The requested route does not exist inside NEXWAVE.
      </p>
      <Link to="/dashboard" className={btnPrimaryClass}>Return to Dashboard</Link>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <DataProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
                <Route path="/networks" element={<ProtectedShell><NetworksPage /></ProtectedShell>} />
                <Route path="/routers" element={<ProtectedShell><RoutersPage /></ProtectedShell>} />
                <Route path="/routers/:id" element={<ProtectedShell><RouterDetailPage /></ProtectedShell>} />
                <Route path="/clients" element={<ProtectedShell><ClientsPage /></ProtectedShell>} />
                <Route path="/clients/:id" element={<ProtectedShell><ClientDetailPage /></ProtectedShell>} />
                <Route path="/bandwidth" element={<ProtectedShell><BandwidthPage /></ProtectedShell>} />
                <Route path="/analytics" element={<ProtectedShell><AnalyticsPage /></ProtectedShell>} />
                <Route path="/topology" element={<ProtectedShell><TopologyPage /></ProtectedShell>} />
                <Route path="/security" element={<ProtectedShell><SecurityPage /></ProtectedShell>} />
                <Route path="/guest-wifi" element={<ProtectedShell><GuestWifiPage /></ProtectedShell>} />
                <Route path="/vouchers" element={<ProtectedShell><VouchersPage /></ProtectedShell>} />
                <Route path="/customers" element={<ProtectedShell><CustomersPage /></ProtectedShell>} />
                <Route path="/customers/:id" element={<ProtectedShell><CustomerDetailPage /></ProtectedShell>} />
                <Route path="/plans" element={<ProtectedShell><PlansPage /></ProtectedShell>} />
                <Route path="/subscriptions" element={<ProtectedShell><SubscriptionsPage /></ProtectedShell>} />
                <Route path="/billing" element={<ProtectedShell><BillingPage /></ProtectedShell>} />
                <Route path="/notifications" element={<ProtectedShell><NotificationsPage /></ProtectedShell>} />
                <Route path="/audit-logs" element={<ProtectedShell><AuditLogsPage /></ProtectedShell>} />
                <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />
                <Route path="*" element={<ProtectedShell><NotFoundPage /></ProtectedShell>} />
              </Routes>
            </BrowserRouter>
          </DataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
