'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Zap,
  FlaskConical,
  ShieldCheck,
  Briefcase,
  Eye,
  Copy,
  Check,
  ArrowRight,
  Wallet,
  Ticket,
  WifiOff,
  Sparkles,
  RotateCcw,
  Loader2,
  Router,
  Users,
  Activity,
  LogOut,
  CloudOff,
} from 'lucide-react';
import {
  DEMO_EVENT,
  DEMO_PERSONAS,
  getStore,
  isDemoMode,
  resetDemoData,
  setDemoMode,
  signInDemo,
  simActivityBurst,
  simOutage,
  simPayment,
  simVouchers,
} from '@/lib/demo';
import { clearAuth } from '@/lib/api';
import type { DemoActivity, DemoPersona } from '@/lib/demo';
import { canWrite, getRole } from '@/lib/roles';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Lock } from 'lucide-react';

const personaIcons = { admin: ShieldCheck, agent: Briefcase, viewer: Eye } as const;

const toneDot: Record<DemoActivity['tone'], string> = {
  success: 'bg-emerald-500',
  info: 'bg-sky-500',
  warning: 'bg-amber-500',
};

function CopyChip({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
      title="Copy"
      className="group inline-flex items-center gap-1.5 rounded-md border border-line bg-field px-2 py-1 font-mono text-[11.5px] text-foreground transition-colors hover:border-brand-500/50"
    >
      {text}
      {copied ? (
        <Check size={11} className="text-emerald-500" />
      ) : (
        <Copy size={11} className="text-subtle transition-colors group-hover:text-brand-500" />
      )}
    </button>
  );
}

export default function DemoPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [active, setActive] = useState(false);
  const [writable, setWritable] = useState(true);
  const [stats, setStats] = useState({ devices: 0, online: 0, vouchers: 0, payments: 0, revenue: 0 });
  const [activity, setActivity] = useState<DemoActivity[]>([]);

  useEffect(() => {
    const sync = () => {
      const on = isDemoMode();
      setActive(on);
      setWritable(!on || canWrite(getRole()));
      const s = getStore();
      const completed = s.payments.filter(p => p.status === 'completed');
      setStats({
        devices: s.devices.length,
        online: s.devices.filter(d => d.status === 'online').length,
        vouchers: s.vouchers.length,
        payments: s.payments.length,
        revenue: completed.reduce((sum, p) => sum + p.amount, 0),
      });
      setActivity(s.activity);
    };
    sync();
    window.addEventListener(DEMO_EVENT, sync);
    return () => window.removeEventListener(DEMO_EVENT, sync);
  }, []);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const enter = (persona: DemoPersona) => {
    setBusy(`signin-${persona.id}`);
    signInDemo(persona.id);
    router.push('/dashboard');
  };

  const exitDemo = () => {
    setDemoMode(false);
    clearAuth();
  };

  const simActions = [
    { key: 'pay', label: 'Simulate a payment', desc: 'A customer pays for a random package', icon: Wallet, fn: () => simPayment() },
    { key: 'vouchers', label: 'Generate vouchers', desc: 'Mint a batch of 10 codes', icon: Ticket, fn: () => simVouchers(10) },
    { key: 'outage', label: 'Toggle device outage', desc: 'Flips a device online / offline', icon: WifiOff, fn: () => simOutage() },
    { key: 'burst', label: 'Activity burst', desc: 'Payment + vouchers + device event', icon: Sparkles, fn: () => simActivityBurst() },
  ];

  const statCards = [
    { label: 'Devices online', value: `${stats.online}/${stats.devices}`, icon: Router },
    { label: 'Vouchers', value: String(stats.vouchers), icon: Ticket },
    { label: 'Payments', value: String(stats.payments), icon: Wallet },
    { label: 'Demo revenue', value: `$${stats.revenue.toFixed(2)}`, icon: Users },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Aurora accents */}
      <div className="pointer-events-none absolute -top-48 left-1/2 h-[26rem] w-[44rem] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl animate-aurora-drift" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl animate-aurora-drift [animation-delay:-8s]" />

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-line/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-violet-600 shadow-glow-sm">
              <span className="absolute inset-0 rounded-xl shadow-inner-hi" />
              <Zap size={17} className="text-white" fill="currentColor" />
            </div>
            <div>
              <p className="font-display text-[15px] font-semibold leading-tight tracking-tight text-foreground">
                HotspotCloud
              </p>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
                Demo Console
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {active ? (
              <button
                onClick={exitDemo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-1.5 text-[12.5px] font-medium text-red-600 ring-1 ring-inset ring-red-500/25 transition-colors hover:bg-red-500/20 dark:text-red-300"
              >
                <LogOut size={13} /> Exit demo
              </button>
            ) : (
              <a
                href="/login"
                className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-hover hover:text-foreground"
              >
                Real sign-in
              </a>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {/* Hero */}
        <div className="mb-10 max-w-2xl animate-fade-up">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-[12px] font-medium text-brand-600 dark:text-brand-300">
            <FlaskConical size={13} />
            {active ? 'Demo mode is ON — everything is simulated' : 'Sandboxed demo environment'}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Test drive the <span className="text-glow">whole platform</span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">
            Pick a persona, jump straight into the dashboard, and fire simulated actions —
            payments, voucher batches, device outages. Everything runs against a local fake
            backend, so <span className="font-medium text-foreground">no API server is required</span>.
          </p>
        </div>

        {/* Live store stats */}
        <div className="stagger mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3 shadow-card backdrop-blur-xl"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/25 dark:text-brand-300">
                <Icon size={16} />
              </div>
              <div>
                <p className="tnum font-display text-lg font-semibold leading-tight text-foreground">{value}</p>
                <p className="text-[11px] text-subtle">{label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left: credentials + actions */}
          <div className="space-y-6 lg:col-span-3">
            {/* Personas */}
            <section className="animate-fade-up">
              <h2 className="mb-3 flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
                <Users size={15} className="text-brand-500 dark:text-brand-300" />
                Demo credentials
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {DEMO_PERSONAS.map(persona => {
                  const Icon = personaIcons[persona.id as keyof typeof personaIcons] ?? ShieldCheck;
                  return (
                    <div
                      key={persona.id}
                      className="group flex flex-col rounded-2xl border border-line bg-card p-4 shadow-card backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-card-hover"
                    >
                      <div className="mb-3 flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/25 dark:text-brand-300">
                          <Icon size={16} />
                        </div>
                        <div>
                          <p className="text-[13.5px] font-semibold text-foreground">{persona.label}</p>
                          <p className="text-[10.5px] uppercase tracking-wider text-subtle">{persona.role}</p>
                        </div>
                      </div>
                      <p className="mb-3 text-[12px] leading-snug text-muted">{persona.description}</p>
                      <div className="mb-3 flex flex-col items-start gap-1.5">
                        <CopyChip text={persona.email} />
                        <CopyChip text={persona.password} />
                      </div>
                      <button
                        onClick={() => enter(persona)}
                        disabled={busy !== null}
                        className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-b from-brand-500 to-brand-600 px-3 py-2 text-[12.5px] font-medium text-white shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2),0_6px_16px_-6px_rgb(99_102_241/0.55)] transition-all hover:from-brand-400 hover:to-brand-600 active:scale-[0.97] disabled:opacity-50"
                      >
                        {busy === `signin-${persona.id}` ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <>
                            Sign in <ArrowRight size={13} />
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[12px] text-subtle">
                Admin credentials also work against the real API if it's running.
              </p>
            </section>

            {/* Simulated actions */}
            <section className="animate-fade-up [animation-delay:100ms]">
              <h2 className="mb-3 flex items-center gap-2 font-display text-[15px] font-semibold text-foreground">
                <Activity size={15} className="text-brand-500 dark:text-brand-300" />
                Simulated actions
              </h2>
              {!writable && (
                <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-[12.5px] text-sky-700 dark:text-sky-300">
                  <Lock size={14} className="mt-0.5 shrink-0" />
                  You're signed in as a <span className="font-semibold">Viewer</span> — simulated
                  actions are disabled for read-only roles.
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {simActions.map(({ key, label, desc, icon: Icon, fn }) => (
                  <button
                    key={key}
                    onClick={() => run(key, fn)}
                    disabled={busy !== null || !writable}
                    className="group flex items-start gap-3 rounded-2xl border border-line bg-card p-4 text-left shadow-card backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-card-hover disabled:pointer-events-none disabled:opacity-60"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500 ring-1 ring-inset ring-brand-500/25 transition-transform group-hover:scale-110 dark:text-brand-300">
                      {busy === key ? <Loader2 size={17} className="animate-spin" /> : <Icon size={17} />}
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-foreground">{label}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-muted">{desc}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => run('reset', async () => resetDemoData())}
                  disabled={busy !== null || !writable}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-raised disabled:opacity-50"
                >
                  {busy === 'reset' ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                  Reset demo data
                </button>
                <button
                  onClick={() => {
                    if (!active) setDemoMode(true);
                    router.push('/dashboard');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-[12.5px] font-medium text-background shadow-sm transition-opacity hover:opacity-90"
                >
                  Open dashboard <ArrowRight size={14} />
                </button>
              </div>
            </section>
          </div>

          {/* Right: live activity feed */}
          <aside className="lg:col-span-2">
            <div className="animate-fade-up rounded-2xl border border-line bg-card shadow-card backdrop-blur-xl [animation-delay:150ms]">
              <div className="flex items-center justify-between border-b border-line/60 px-5 py-4">
                <h2 className="font-display text-[15px] font-semibold text-foreground">Live activity</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-600 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse-dot" /> Live
                </span>
              </div>
              <ul className="max-h-[26rem] divide-y divide-line/50 overflow-y-auto">
                {activity.length === 0 && (
                  <li className="px-5 py-8 text-center text-sm text-subtle">
                    No activity yet — run a simulated action
                  </li>
                )}
                {activity.map(a => (
                  <li key={a.id} className="flex items-start gap-3 px-5 py-3">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${toneDot[a.tone]}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-foreground">{a.label}</p>
                      <p className="truncate text-[12px] text-muted">{a.detail}</p>
                    </div>
                    <span className="tnum shrink-0 text-[11px] text-subtle">
                      {new Date(a.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-line/70 bg-raised/40 px-4 py-3 text-[12px] leading-relaxed text-muted">
              <CloudOff size={15} className="mt-0.5 shrink-0 text-subtle" />
              <p>
                Demo data lives only in your browser (localStorage). Every page and chart reads
                from it while demo mode is on — flip it off to go back to the real API.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
