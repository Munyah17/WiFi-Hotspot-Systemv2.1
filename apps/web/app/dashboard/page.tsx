'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Skeleton, CardSkeleton } from '@/components/ui/Skeleton';
import { AreaChart, DonutChart, BarChart } from '@/components/charts';
import { api } from '@/lib/api';
import type { Device, Voucher, Payment, Customer } from '@/lib/types';
import {
  Router,
  Ticket,
  Wallet,
  Users,
  TrendingUp,
  Activity,
  Percent,
  Eye,
} from 'lucide-react';
import { getRole } from '@/lib/roles';

const DONUT_COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#64748b'];

export default function DashboardPage() {
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [vouchers, setVouchers] = useState<Voucher[] | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [customers, setCustomers] = useState<Customer[] | null>(null);

  useEffect(() => {
    api.get<Device[]>('/devices').then(setDevices).catch(() => setDevices([]));
    api.get<Voucher[]>('/vouchers').then(setVouchers).catch(() => setVouchers([]));
    api.get<Payment[]>('/payments').then(setPayments).catch(() => setPayments([]));
    api.get<Customer[]>('/customers').then(setCustomers).catch(() => setCustomers([]));
  }, []);

  const loading = devices === null || vouchers === null || payments === null || customers === null;

  const stats = useMemo(() => {
    const d = devices ?? [];
    const v = vouchers ?? [];
    const p = payments ?? [];
    const c = customers ?? [];
    const completed = p.filter(x => x.status === 'completed');
    const revenue = completed.reduce((s, x) => s + x.amount, 0);
    const now = Date.now();
    const weekAgo = now - 7 * 86400000;
    const lastWeek = completed.filter(x => new Date(x.createdAt).getTime() > weekAgo).reduce((s, x) => s + x.amount, 0);
    const prevWeek = completed.filter(x => {
      const t = new Date(x.createdAt).getTime();
      return t <= weekAgo && t > weekAgo - 7 * 86400000;
    }).reduce((s, x) => s + x.amount, 0);
    const revenueTrend =
      prevWeek > 0 ? { value: `${(((lastWeek - prevWeek) / prevWeek) * 100).toFixed(0)}%`, positive: lastWeek >= prevWeek } : undefined;
    return {
      onlineDevices: d.filter(x => x.status === 'online').length,
      totalDevices: d.length,
      activeVouchers: v.filter(x => x.status === 'active').length,
      revenue,
      revenueTrend,
      customers: c.length,
    };
  }, [devices, vouchers, payments, customers]);

  const revenueSeries = useMemo(() => {
    const p = payments ?? [];
    const days: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const total = p
        .filter(x => x.status === 'completed' && x.createdAt.slice(0, 10) === key)
        .reduce((s, x) => s + x.amount, 0);
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), value: total });
    }
    return days;
  }, [payments]);

  const voucherDonut = useMemo(() => {
    const v = vouchers ?? [];
    const counts = new Map<string, number>();
    for (const x of v) counts.set(x.status, (counts.get(x.status) ?? 0) + 1);
    const labels: Record<string, string> = {
      unused: 'Unused',
      active: 'Active',
      expired: 'Expired',
      revoked: 'Revoked',
      suspended: 'Suspended',
    };
    return Array.from(counts.entries()).map(([status, value], i) => ({
      label: labels[status] ?? status,
      value,
      color: DONUT_COLORS[i % DONUT_COLORS.length],
    }));
  }, [vouchers]);

  const deviceBars = useMemo(() => {
    const d = devices ?? [];
    return [
      { label: 'Online', value: d.filter(x => x.status === 'online').length, color: '#10b981' },
      { label: 'Offline', value: d.filter(x => x.status === 'offline').length, color: '#f43f5e' },
      { label: 'Degraded', value: d.filter(x => x.status === 'degraded').length, color: '#f59e0b' },
      { label: 'Unknown', value: d.filter(x => !['online', 'offline', 'degraded'].includes(x.status)).length, color: '#94a3b8' },
    ];
  }, [devices]);

  const recentPayments = useMemo(
    () =>
      [...(payments ?? [])]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 5),
    [payments],
  );

  const onlineDevices = (devices ?? []).filter(d => d.status === 'online');
  const role = getRole();
  const vouchersSold = (vouchers ?? []).filter(v => v.status !== 'unused').length;

  return (
    <div className="stagger">
      <div className="mb-7">
        <h1 className="font-display text-[22px] font-semibold tracking-tight text-foreground">
          {role === 'agent' ? 'Agent Portal' : 'Dashboard'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {role === 'viewer' && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300">
          <Eye size={16} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-medium">Read-only access.</span> You're browsing in the Viewer
            role — all modules are visible, but creating or changing data is disabled.
          </p>
        </div>
      )}

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <>
            <CardSkeleton /><CardSkeleton /><CardSkeleton /><CardSkeleton />
          </>
        ) : role === 'agent' ? (
          <>
            <StatCard
              label="My Sales"
              value={`$${stats.revenue.toFixed(2)}`}
              hint="completed orders"
              trend={stats.revenueTrend}
              icon={<Wallet size={18} />}
              accent="emerald"
            />
            <StatCard
              label="Est. Commission"
              value={`$${(stats.revenue * 0.1).toFixed(2)}`}
              hint="at 10% rate"
              icon={<Percent size={18} />}
              accent="violet"
            />
            <StatCard
              label="Vouchers Sold"
              value={String(vouchersSold)}
              hint={`${stats.activeVouchers} currently active`}
              icon={<Ticket size={18} />}
              accent="brand"
            />
            <StatCard
              label="Customers"
              value={String(stats.customers)}
              hint="in your book"
              icon={<Users size={18} />}
              accent="sky"
            />
          </>
        ) : (
          <>
            <StatCard
              label="Revenue"
              value={`$${stats.revenue.toFixed(2)}`}
              hint="all time"
              trend={stats.revenueTrend}
              icon={<Wallet size={18} />}
              accent="emerald"
            />
            <StatCard
              label="Devices Online"
              value={`${stats.onlineDevices}/${stats.totalDevices}`}
              hint="connected now"
              icon={<Router size={18} />}
              accent="brand"
            />
            <StatCard
              label="Active Vouchers"
              value={String(stats.activeVouchers)}
              hint={`${(vouchers ?? []).length} total`}
              icon={<Ticket size={18} />}
              accent="violet"
            />
            <StatCard
              label="Customers"
              value={String(stats.customers)}
              hint="registered"
              icon={<Users size={18} />}
              accent="sky"
            />
          </>
        )}
      </div>

      {/* Charts row */}
      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Revenue</CardTitle>
              <CardDescription>Completed payments, last 7 days</CardDescription>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
              <TrendingUp size={12} className="animate-pulse-dot" /> Live
            </span>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <AreaChart data={revenueSeries} height={210} formatValue={v => `$${v.toFixed(2)}`} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Voucher Status</CardTitle>
            <CardDescription>Distribution across all codes</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            {loading ? (
              <Skeleton className="h-44 w-44 rounded-full" />
            ) : voucherDonut.length === 0 ? (
              <p className="py-10 text-sm text-subtle">No vouchers yet</p>
            ) : (
              <DonutChart data={voucherDonut} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-start justify-between">
            <div>
              <CardTitle>Recent Payments</CardTitle>
              <CardDescription>Latest transactions across all methods</CardDescription>
            </div>
            <a
              href="/dashboard/payments"
              className="text-[13px] font-medium text-brand-600 transition-colors hover:text-brand-500 dark:text-brand-300 dark:hover:text-brand-200"
            >
              View all
            </a>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-3 p-6">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : recentPayments.length === 0 ? (
              <p className="px-6 pb-6 text-sm text-subtle">No payments recorded yet</p>
            ) : (
              <ul className="divide-y divide-line/60">
                {recentPayments.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-hover/50">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-raised text-muted ring-1 ring-inset ring-line/60">
                      <Wallet size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {p.paymentMethod}
                        {p.transactionId ? <span className="ml-2 font-normal text-subtle">{p.transactionId}</span> : null}
                      </p>
                      <p className="text-xs text-subtle">
                        {new Date(p.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="tnum text-sm font-semibold text-foreground">
                      ${p.amount.toFixed(2)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        p.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30'
                          : p.status === 'pending'
                            ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30'
                            : 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30'
                      }`}
                    >
                      {p.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Device Health</CardTitle>
            <CardDescription>Current fleet status</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <>
                <BarChart data={deviceBars} height={140} />
                <div className="mt-4 space-y-2.5 border-t border-line/60 pt-4">
                  {onlineDevices.slice(0, 4).map(d => (
                    <div key={d.id} className="flex items-center gap-2.5 text-sm">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                      <span className="min-w-0 flex-1 truncate text-muted">{d.name}</span>
                      <span className="text-xs capitalize text-subtle">{d.vendor}</span>
                    </div>
                  ))}
                  {onlineDevices.length === 0 && (
                    <p className="flex items-center gap-2 text-sm text-subtle">
                      <Activity size={14} /> No devices online
                    </p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
