'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wifi, Router, Ticket, CreditCard, Users, BarChart3, Globe2,
  ShieldCheck, ArrowRight, Check, ChevronRight, Menu, X,
} from 'lucide-react';

const features = [
  {
    icon: Router,
    title: 'Any router, one console',
    desc: 'MikroTik, Ruijie, TP-Link, Wavlink and OpenWrt managed through a single vendor-agnostic layer.',
  },
  {
    icon: Ticket,
    title: 'Vouchers in seconds',
    desc: 'Generate batches, print cards, track redemption and expiry across every site.',
  },
  {
    icon: CreditCard,
    title: 'Payments that just work',
    desc: 'M-Pesa, cash, card and agent collections reconciled automatically per tenant.',
  },
  {
    icon: Users,
    title: 'Agents & resellers',
    desc: 'Give sellers scoped dashboards, track commissions, and grow without losing control.',
  },
  {
    icon: BarChart3,
    title: 'Reports that tell a story',
    desc: 'Revenue, uptime and usage trends visualised live — no exports, no spreadsheets.',
  },
  {
    icon: Globe2,
    title: 'Multi-site by design',
    desc: 'Run one café or a hundred estates. Every tenant, site and device stays isolated.',
  },
];

const stats = [
  { value: '5+', label: 'Router vendors supported' },
  { value: '99.9%', label: 'Platform uptime' },
  { value: '10k+', label: 'Vouchers issued daily' },
  { value: '<60s', label: 'To onboard a new site' },
];

const steps = [
  { n: '01', title: 'Connect a router', desc: 'Point your device at HotspotCloud — we auto-detect the vendor and provision it.' },
  { n: '02', title: 'Create packages', desc: 'Set speed, data caps and prices. Push them live to every site at once.' },
  { n: '03', title: 'Start selling', desc: 'Print vouchers or take M-Pesa payments. Watch revenue land in real time.' },
];

const plans = [
  {
    name: 'Basic', price: '$10', per: '/mo',
    desc: 'A single router — cafés, kiosks, one-off hotspots',
    features: ['1 router (terminal)', 'Unlimited vouchers', 'Payments & reports', 'Community support'],
  },
  {
    name: 'Business', price: '$20', per: '/mo',
    desc: '2–15 routers for growing operators',
    features: ['2–15 routers', 'Unlimited vouchers', 'Agent dashboards', 'M-Pesa integration', 'Priority support'],
    highlight: true,
  },
  {
    name: 'Enterprise', price: '$50', per: '/mo',
    desc: '16–100 routers for serious fleets',
    features: ['16–100 routers', 'Everything in Business', 'Multi-site management', 'API access', 'Dedicated support'],
  },
];

const extendedPlans = [
  {
    name: 'Custom', price: 'Negotiable', desc: 'Huge fleets and special requirements',
    features: ['Unlimited routers', 'Custom integrations', 'Volume pricing', 'Onboarding & SLA'],
    cta: 'Contact sales', href: 'mailto:sales@hotspotcloud.com',
  },
  {
    name: 'Lifetime', price: '$500', per: ' once', desc: 'Pay once, run it forever',
    features: ['Unlimited routers', 'Everything in Enterprise', 'Lifetime updates', 'No monthly fees'],
    cta: 'Buy once', href: '/register', note: 'Fair Usage Policy applies',
  },
];

export default function HomePage() {
  const [signedIn, setSignedIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setSignedIn(!!localStorage.getItem('token'));
  }, []);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setMenuOpen(false)} aria-label="HotspotCloud home">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
              <Wifi size={17} className="text-white" />
            </div>
            <span className="font-display text-[15px] font-semibold tracking-tight">HotspotCloud</span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-muted md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <a href="#pricing" className="transition-colors hover:text-foreground">Pricing</a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {signedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-brand-500"
              >
                Open dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground">
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-brand-500"
                >
                  Get started <ArrowRight size={14} />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-card text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground md:hidden"
          >
            {menuOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-line/70 bg-background px-4 pb-5 pt-2 animate-fade-in md:hidden">
            <nav className="flex flex-col py-1 text-[14px] font-medium text-foreground">
              {[
                { href: '#features', label: 'Features' },
                { href: '#how', label: 'How it works' },
                { href: '#pricing', label: 'Pricing' },
              ].map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 transition-colors hover:bg-hover"
                >
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2.5 border-t border-line/70 pt-4">
              {signedIn ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-[13.5px] font-medium text-white shadow-sm"
                >
                  Open dashboard <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link
                    href="/register"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2.5 text-[13.5px] font-medium text-white shadow-sm"
                  >
                    Get started <ArrowRight size={14} />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex items-center justify-center rounded-lg border border-line bg-card px-4 py-2.5 text-[13.5px] font-medium text-foreground transition-colors hover:bg-raised"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pt-24">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[36rem] bg-[radial-gradient(48rem_24rem_at_50%_0%,rgb(14_165_233/0.10),transparent_70%)]" />
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1.5 text-[12px] font-medium text-brand-700 animate-fade-up dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
          Vendor-agnostic hotspot management
        </div>
        <h1 className="mx-auto mt-6 max-w-3xl font-display text-[34px] font-semibold leading-[1.1] tracking-tight animate-fade-up sm:text-[48px] lg:text-[56px] lg:leading-[1.08]">
          Run your Wi-Fi business
          <span className="text-brand-600 dark:text-brand-400"> like a platform</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[15.5px] leading-relaxed text-muted animate-fade-up [animation-delay:80ms]">
          One console for routers, vouchers, payments and agents — across every site you operate.
          Works with the hardware you already own.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3 animate-fade-up [animation-delay:150ms]">
          <Link
            href={signedIn ? '/dashboard' : '/register'}
            className="group inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-[14.5px] font-medium text-white shadow-sm transition-colors hover:bg-brand-500"
          >
            {signedIn ? 'Open dashboard' : 'Start 14-day trial'}
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-card px-6 py-3 text-[14.5px] font-medium text-foreground shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover dark:hover:border-brand-500/40"
          >
            Sign in
          </Link>
        </div>

        {/* Stats */}
        <div className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line shadow-card sm:grid-cols-4 animate-fade-up [animation-delay:220ms]">
          {stats.map((s) => (
            <div key={s.label} className="bg-card px-4 py-5">
              <div className="font-display text-[26px] font-semibold tracking-tight text-foreground tnum">{s.value}</div>
              <div className="mt-1 text-[12px] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-[30px] font-semibold tracking-tight">Everything the hotspot stack needs</h2>
          <p className="mt-3 text-[14.5px] text-muted">From the first router to the thousandth voucher — the full loop lives here.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-xl border border-line bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card-hover dark:hover:border-brand-500/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-brand-200 bg-brand-50 text-brand-600 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-300">
                <f.icon size={18} />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative border-y border-line/70 bg-raised/40 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-[30px] font-semibold tracking-tight">Live in three steps</h2>
            <p className="mt-3 text-[14.5px] text-muted">No firmware flashing, no vendor lock-in.</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.n} className="relative rounded-xl border border-line bg-card p-6 shadow-card">
                {i < steps.length - 1 && (
                  <ChevronRight size={18} className="absolute -right-[17px] top-1/2 hidden -translate-y-1/2 text-subtle md:block" />
                )}
                <span className="font-display text-[13px] font-semibold text-brand-600 dark:text-brand-400">{s.n}</span>
                <h3 className="mt-2.5 text-[15px] font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-[30px] font-semibold tracking-tight">Simple pricing, per terminal</h2>
          <p className="mt-3 text-[14.5px] text-muted">Every plan starts with a 14-day free trial — no card required.</p>
        </div>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative rounded-xl border p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover ${
                p.highlight ? 'border-brand-500 bg-card ring-1 ring-brand-500/20' : 'border-line bg-card'
              }`}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-3 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                  Popular
                </span>
              )}
              <h3 className="text-[15px] font-semibold tracking-tight">{p.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-display text-[32px] font-semibold tracking-tight tnum">{p.price}</span>
                {p.per && <span className="text-[13px] text-muted">{p.per}</span>}
              </div>
              <p className="mt-1 text-[13px] text-muted">{p.desc}</p>
              <ul className="mt-5 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-foreground/85">
                    <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className={`mt-6 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[13.5px] font-medium transition-colors ${
                  p.highlight
                    ? 'bg-brand-600 text-white shadow-sm hover:bg-brand-500'
                    : 'border border-line bg-raised/60 text-foreground hover:bg-hover'
                }`}
              >
                Start free trial <ArrowRight size={14} />
              </Link>
            </div>
          ))}
        </div>

        {/* Custom + Lifetime */}
        <div className="mx-auto mt-5 grid max-w-3xl gap-5 sm:grid-cols-2">
          {extendedPlans.map((p) => (
            <div
              key={p.name}
              className="relative rounded-xl border border-line bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover"
            >
              <h3 className="text-[15px] font-semibold tracking-tight">{p.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-display text-[28px] font-semibold tracking-tight tnum">{p.price}</span>
                {p.per && <span className="text-[13px] text-muted">{p.per}</span>}
              </div>
              <p className="mt-1 text-[13px] text-muted">{p.desc}</p>
              <ul className="mt-5 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[13.5px] text-foreground/85">
                    <Check size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={p.href}
                className="mt-6 flex items-center justify-center gap-1.5 rounded-lg border border-line bg-raised/60 py-2.5 text-[13.5px] font-medium text-foreground transition-colors hover:bg-hover"
              >
                {p.cta} <ArrowRight size={14} />
              </Link>
              {p.note && (
                <Link
                  href="/terms#fair-usage"
                  className="mt-2.5 block text-center text-[11.5px] text-subtle transition-colors hover:text-muted"
                >
                  {p.note}
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-brand-200 bg-brand-50/60 p-6 text-center shadow-card dark:border-brand-500/25 dark:bg-brand-500/5 sm:p-10 lg:p-14">
          <ShieldCheck size={28} className="mx-auto text-brand-600 dark:text-brand-400" />
          <h2 className="mx-auto mt-4 max-w-lg font-display text-[23px] font-semibold tracking-tight sm:text-[28px] lg:text-[32px]">
            Your network is already good enough. Your tooling wasn't.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[14px] text-muted">
            Every plan starts with a 14-day free trial — real routers, real vouchers, no card required.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-[14px] font-medium text-white shadow-sm transition-colors hover:bg-brand-500"
            >
              <Wifi size={15} /> Start your 14-day trial
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line/70 bg-raised/40">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600">
              <Wifi size={13} className="text-white" />
            </div>
            <span className="font-display text-[14px] font-semibold">HotspotCloud</span>
            <span className="text-[12px] text-subtle">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 text-[12.5px] text-muted">
            <Link href="/terms" className="transition-colors hover:text-foreground">Terms</Link>
            <Link href="/login" className="transition-colors hover:text-foreground">Sign in</Link>
            <Link href="/register" className="transition-colors hover:text-foreground">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
