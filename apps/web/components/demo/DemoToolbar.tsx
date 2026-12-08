'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FlaskConical,
  Wallet,
  Ticket,
  WifiOff,
  Sparkles,
  RotateCcw,
  ChevronDown,
  X,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import {
  DEMO_EVENT,
  getStore,
  isDemoMode,
  resetDemoData,
  setDemoMode,
  simActivityBurst,
  simOutage,
  simPayment,
  simVouchers,
} from '@/lib/demo';
import { clearAuth } from '@/lib/api';
import { canWrite, getRole } from '@/lib/roles';
import type { DemoActivity } from '@/lib/demo';

const toneColor: Record<DemoActivity['tone'], string> = {
  success: 'text-emerald-500 dark:text-emerald-400',
  info: 'text-sky-500 dark:text-sky-400',
  warning: 'text-amber-500 dark:text-amber-400',
};

const toneDot: Record<DemoActivity['tone'], string> = {
  success: 'bg-emerald-500',
  info: 'bg-sky-500',
  warning: 'bg-amber-500',
};

export function DemoToolbar() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [activity, setActivity] = useState<DemoActivity[]>([]);
  const [writable, setWritable] = useState(true);

  useEffect(() => {
    const sync = () => {
      const on = isDemoMode();
      setEnabled(on);
      setWritable(canWrite(getRole()));
      if (on) setActivity(getStore().activity.slice(0, 4));
    };
    sync();
    window.addEventListener(DEMO_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DEMO_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!enabled) return null;

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const actions = [
    { key: 'pay', label: 'Payment', icon: Wallet, fn: () => simPayment() },
    { key: 'vouchers', label: 'Vouchers ×10', icon: Ticket, fn: () => simVouchers(10) },
    { key: 'outage', label: 'Toggle outage', icon: WifiOff, fn: () => simOutage() },
    { key: 'burst', label: 'Activity burst', icon: Sparkles, fn: () => simActivityBurst() },
  ];

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open && (
        <div className="w-72 animate-scale-in rounded-2xl border border-line bg-card p-4 shadow-pop backdrop-blur-2xl">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot" />
              <p className="font-display text-[13px] font-semibold tracking-tight text-foreground">
                Demo Mode
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Collapse demo toolbar"
              className="rounded-md p-1 text-subtle transition-colors hover:bg-hover hover:text-foreground"
            >
              <ChevronDown size={15} />
            </button>
          </div>

          {writable ? (
            <div className="grid grid-cols-2 gap-1.5">
              {actions.map(({ key, label, icon: Icon, fn }) => (
                <button
                  key={key}
                  onClick={() => run(key, fn)}
                  disabled={busy !== null}
                  className="flex items-center gap-1.5 rounded-lg border border-line bg-field px-2.5 py-2 text-left text-[12px] font-medium text-foreground transition-colors hover:bg-raised disabled:opacity-50"
                >
                  {busy === key ? <Loader2 size={13} className="animate-spin" /> : <Icon size={13} className="text-brand-500 dark:text-brand-300" />}
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[12px] font-medium text-sky-600 dark:text-sky-300">
              Read-only role — simulated actions are disabled
            </div>
          )}

          {activity.length > 0 && (
            <div className="mt-3 border-t border-line/60 pt-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
                Recent activity
              </p>
              <ul className="space-y-1.5">
                {activity.map(a => (
                  <li key={a.id} className="flex items-start gap-2 text-[11.5px]">
                    <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${toneDot[a.tone]}`} />
                    <div className="min-w-0">
                      <p className={`truncate font-medium ${toneColor[a.tone]}`}>{a.label}</p>
                      <p className="truncate text-subtle">{a.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-3 flex items-center gap-1.5 border-t border-line/60 pt-3">
            <button
              onClick={() => router.push('/demo')}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-raised px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-hover"
            >
              <ExternalLink size={12} /> Console
            </button>
            {writable && (
              <button
                onClick={() => resetDemoData()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-raised px-2.5 py-1.5 text-[12px] font-medium text-foreground transition-colors hover:bg-hover"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
            <button
              onClick={() => {
                setDemoMode(false);
                localStorage.removeItem('demo-store');
                clearAuth();
                window.location.href = '/demo';
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[12px] font-medium text-red-600 ring-1 ring-inset ring-red-500/25 transition-colors hover:bg-red-500/20 dark:text-red-300"
            >
              <X size={12} /> Exit
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-brand-500/40 bg-card px-4 py-2 text-[13px] font-semibold text-foreground shadow-glow-sm backdrop-blur-2xl transition-all hover:scale-105 hover:shadow-glow"
      >
        <FlaskConical size={15} className="text-brand-500 dark:text-brand-300" />
        Demo
        <span className="h-2 w-2 rounded-full bg-brand-500 animate-pulse-dot" />
      </button>
    </div>
  );
}
