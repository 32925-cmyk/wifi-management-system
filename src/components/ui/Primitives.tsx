import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Info,
  Laptop,
  ShieldAlert,
  Smartphone,
  Tablet,
  Tv,
  X,
} from 'lucide-react';
import type { DeviceType, SeverityLevel } from '../../types/nexwave.ts';

export function Surface({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white dark:bg-[#151D32] border border-slate-200/80 dark:border-slate-800/80 rounded-xl ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  breadcrumb,
  actions,
}: {
  title: string;
  description?: string;
  breadcrumb?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="min-w-0 space-y-1">
        {breadcrumb && (
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium tracking-wide">
            {breadcrumb}
          </p>
        )}
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function SimulatedNotice({ label = 'Simulated telemetry' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
      <Info className="w-3.5 h-3.5 text-[#16C7D9]" />
      <span>{label}</span>
    </span>
  );
}

export function KpiCard({
  label,
  value,
  meta,
  accent,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  meta?: string;
  accent?: 'violet' | 'cyan' | 'green' | 'amber' | 'red';
  icon: React.ComponentType<{ className?: string }>;
}) {
  const iconColor =
    accent === 'cyan'
      ? 'text-[#16C7D9]'
      : accent === 'green'
        ? 'text-[#28D7A0]'
        : accent === 'amber'
          ? 'text-[#FFB547]'
          : accent === 'red'
            ? 'text-[#FF5570]'
            : 'text-[#795BFF]';

  return (
    <Surface className="p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
        <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} />
      </div>
      <div className="space-y-1">
        <div className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
          {value}
        </div>
        {meta && (
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {meta}
          </p>
        )}
      </div>
    </Surface>
  );
}

// Clean zero-pill semantic status indicator (always icon + explicit label)
export function StatusLabel({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const normalized = status.toLowerCase();
  let color = 'text-slate-500 dark:text-slate-400';
  let Icon = Info;

  if (['online', 'connected', 'active', 'paid', 'trusted', 'healthy'].includes(normalized)) {
    color = 'text-[#149A71] dark:text-[#28D7A0]';
    Icon = CheckCircle2;
  } else if (['degraded', 'paused', 'warning', 'expiring', 'pending', 'unknown', 'unused', 'not_configured'].includes(normalized)) {
    color = 'text-[#B8730A] dark:text-[#FFB547]';
    Icon = AlertTriangle;
  } else if (['offline', 'blocked', 'suspended', 'expired', 'overdue', 'critical', 'flagged', 'disconnected', 'error'].includes(normalized)) {
    color = 'text-[#D62849] dark:text-[#FF5570]';
    Icon = ShieldAlert;
  }

  const display = label || status.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{display}</span>
    </span>
  );
}

export function SeverityLabel({ severity }: { severity: SeverityLevel }) {
  const label = severity === 'info' ? 'Informational' : severity.charAt(0).toUpperCase() + severity.slice(1);
  return <StatusLabel status={severity} label={label} />;
}

export function DeviceIcon({ type, className = 'w-4 h-4' }: { type: DeviceType; className?: string }) {
  switch (type) {
    case 'phone':
      return <Smartphone className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'tablet':
      return <Tablet className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'iot':
    default:
      return <Cpu className={className} />;
  }
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Info,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="py-12 px-6 text-center flex flex-col items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-500 dark:text-slate-400">
        <Icon className="w-5 h-5" />
      </div>
      <div className="space-y-1 max-w-sm">
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-y divide-slate-200/70 dark:divide-slate-800/70 animate-pulse">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-11 px-4 flex items-center gap-4">
          <div className="h-3 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-3 w-28 bg-slate-200 dark:bg-slate-800 rounded hidden sm:block" />
          <div className="ml-auto h-3 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      ))}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white dark:bg-[#151D32] border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-2xl`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800">
              <div className="space-y-0.5">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                  {title}
                </h2>
                {description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="space-y-5">
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-[#FF5570] text-white hover:bg-[#e8435e] disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md h-full overflow-y-auto bg-white dark:bg-[#151D32] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 bg-white dark:bg-[#151D32] z-10">
              <div className="min-w-0 space-y-0.5">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="Close drawer"
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex-1">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none no-print">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.tone === 'success'
              ? CheckCircle2
              : toast.tone === 'error'
                ? ShieldAlert
                : Info;
          const accent =
            toast.tone === 'success'
              ? 'text-[#28D7A0]'
              : toast.tone === 'error'
                ? 'text-[#FF5570]'
                : 'text-[#16C7D9]';
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-white dark:bg-[#1B2540] border border-slate-200 dark:border-slate-700 shadow-lg"
            >
              <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
              <span className="text-xs font-medium text-slate-800 dark:text-slate-100 flex-1">
                {toast.title}
              </span>
              <button
                onClick={() => onDismiss(toast.id)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export const inputClass =
  'w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1020] border border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#795BFF]/40 focus:border-[#795BFF] transition-colors';

export const labelClass =
  'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5';

export const btnPrimaryClass =
  'inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#795BFF] text-white hover:bg-[#6948ff] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0';

export const btnSecondaryClass =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151D32] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0';
