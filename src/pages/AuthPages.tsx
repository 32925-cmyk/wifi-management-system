import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Wifi } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { btnPrimaryClass, btnSecondaryClass } from '../components/ui/Primitives.tsx';

function AuthSplitLayout({
  mode,
  title,
  subtitle,
}: {
  mode: 'login' | 'register';
  title: string;
  subtitle: string;
}) {
  const { signInGoogle, enterDemoPreview, authError, clearAuthError } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setBusy(true);
    clearAuthError();
    try {
      await signInGoogle();
      navigate('/dashboard');
    } catch {
      // authError displays below
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = () => {
    enterDemoPreview('SUPER_ADMIN');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#0B1020] text-slate-100">
      {/* Visual Panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden border-r border-slate-800/80">
        <img
          src="/src/assets/images/login_network_backdrop_1798639995107.jpg"
          alt="Enterprise fiber-optic network racks"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1020] via-[#0B1020]/55 to-[#0B1020]/30" />

        <div className="relative z-10 flex items-center gap-2.5">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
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
          <span className="font-display text-xl font-bold tracking-tight text-white">NEXWAVE</span>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <p className="text-xs font-medium text-[#16C7D9] tracking-wide">
            Smart WiFi. Total Control.
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-white leading-tight text-balance">
            Centralized command for every router, access point, and subscriber.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Monitor live throughput, shape client bandwidth, issue printable QR vouchers, map topology,
            and enforce role-based security from one unified console.
          </p>
          <div className="pt-2 grid grid-cols-3 gap-4 border-t border-white/10">
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">3</div>
              <div className="text-xs text-slate-400">Sites</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">5 / 8</div>
              <div className="text-xs text-slate-400">Routers / APs</div>
            </div>
            <div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">30</div>
              <div className="text-xs text-slate-400">Tracked Clients</div>
            </div>
          </div>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-[#F4F6FB] dark:bg-[#0B1020] text-slate-900 dark:text-slate-100">
        <div className="w-full max-w-md space-y-6 bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-800 rounded-2xl p-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#795BFF] font-medium lg:hidden">
              <Wifi className="w-4 h-4" />
              <span>NEXWAVE · Smart WiFi. Total Control.</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {title}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-[#FF5570]/10 border border-[#FF5570]/30 text-xs text-[#D62849] dark:text-[#FF8599]">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={busy}
              className={`${btnPrimaryClass} w-full py-2.5 text-sm`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{busy ? 'Opening Google Sign-In...' : mode === 'login' ? 'Continue with Google' : 'Create Account with Google'}</span>
            </button>

            <div className="relative py-2 flex items-center">
              <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-xs text-slate-400">or preview first</span>
              <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
            </div>

            <button
              type="button"
              onClick={handlePreview}
              className={`${btnSecondaryClass} w-full py-2.5 text-sm`}
            >
              <span>Explore Interactive Demo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Google Sign-In provisions your private, persistent cloud workspace. Demo preview runs locally
            in memory so you can test all 20+ routes before signing in.
          </p>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>{mode === 'login' ? 'New to NEXWAVE?' : 'Already have an account?'}</span>
            <Link
              to={mode === 'login' ? '/register' : '/login'}
              className="font-medium text-[#795BFF] hover:underline"
            >
              {mode === 'login' ? 'Create workspace' : 'Sign in'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  return (
    <AuthSplitLayout
      mode="login"
      title="Sign in to NEXWAVE"
      subtitle="Access your multi-site WiFi command center and real-time telemetry."
    />
  );
}

export function RegisterPage() {
  return (
    <AuthSplitLayout
      mode="register"
      title="Create your workspace"
      subtitle="Start managing routers, access points, vouchers, and subscriber plans."
    />
  );
}
