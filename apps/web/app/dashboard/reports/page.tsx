'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { AreaChart, BarChart, DonutChart } from '@/components/charts';
import { api } from '@/lib/api';
import { mockReports } from '@/lib/mock-data';
import type { Device, Payment } from '@/lib/types';
import { DollarSign, ArrowUpToLine, ArrowDownToLine, Router, Download } from 'lucide-react';

const METHOD_COLORS: Record<string, string> = {
  ecocash: '#10b981',
  onemoney: '#3b82f6',
  card: '#8b5cf6',
  cash: '#f59e0b',
  innbucks: '#eab308',
  zipit: '#ef4444',
};

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState('7d');
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);

  useEffect(() => {
    api.get<Device[]>('/devices').then(setDevices).catch(() => setDevices([]));
    api.get<Payment[]>('/payments').then(setPayments).catch(() => setPayments([]));
  }, []);

  const days = dateRange === '1d' ? 1 : dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
  const loading = devices === null || payments === null;

  const revenueData = useMemo(() => {
    const byDay = new Map<string, number>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      byDay.set(d.toISOString().slice(0, 10), 0);
    }
    for (const p of payments ?? []) {
      if (p.status !== 'completed') continue;
      const day = p.createdAt.slice(0, 10);
      if (byDay.has(day)) byDay.set(day, (byDay.get(day) ?? 0) + p.amount);
    }
    return Array.from(byDay.entries()).map(([date, amount]) => ({
      label: new Date(date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      value: amount,
    }));
  }, [payments, days]);

  const methodDonut = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of payments ?? []) {
      if (p.status !== 'completed') continue;
      counts.set(p.paymentMethod, (counts.get(p.paymentMethod) ?? 0) + p.amount);
    }
    return Array.from(counts.entries()).map(([method, value]) => ({
      label: method.charAt(0).toUpperCase() + method.slice(1),
      value: Math.round(value * 100) / 100,
      color: METHOD_COLORS[method] ?? '#64748b',
    }));
  }, [payments]);

  const bandwidthData = mockReports.bandwidth;
  const uploadBars = bandwidthData.map(b => ({ label: b.date.slice(5), value: b.upload / 1024, color: '#10b981' }));
  const downloadBars = bandwidthData.map(b => ({ label: b.date.slice(5), value: b.download / 1024, color: '#4f46e5' }));

  const totalRevenue = revenueData.reduce((s, r) => s + r.value, 0);
  const totalUpload = bandwidthData.reduce((s, b) => s + b.upload, 0);
  const totalDownload = bandwidthData.reduce((s, b) => s + b.download, 0);
  const d = devices ?? [];
  const onlineDevices = d.filter(x => x.status === 'online').length;

  return (
    <div className="stagger">
      <PageHeader
        title="Reports"
        subtitle="Revenue, bandwidth, and fleet analytics"
        actions={
          <>
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              options={[
                { value: '1d', label: 'Last 24 hours' },
                { value: '7d', label: 'Last 7 days' },
                { value: '30d', label: 'Last 30 days' },
                { value: '90d', label: 'Last 90 days' },
              ]}
            />
            <Button variant="outline">
              <Download size={15} /> Export
            </Button>
          </>
        }
      />

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          <><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></>
        ) : (
          <>
            <StatCard label="Revenue" value={`$${totalRevenue.toFixed(2)}`} hint="completed payments" icon={<DollarSign size={18} />} accent="emerald" />
            <StatCard label="Upload" value={`${(totalUpload / 1024).toFixed(1)} GB`} hint="last 7 days" icon={<ArrowUpToLine size={18} />} accent="sky" />
            <StatCard label="Download" value={`${(totalDownload / 1024).toFixed(1)} GB`} hint="last 7 days" icon={<ArrowDownToLine size={18} />} accent="brand" />
            <StatCard label="Online Devices" value={`${onlineDevices}/${d.length}`} hint="fleet status" icon={<Router size={18} />} accent="violet" />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="mb-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue Over Time</CardTitle>
            <CardDescription>Completed payments per day</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-52 w-full" /> : <AreaChart data={revenueData} height={220} formatValue={v => `$${v.toFixed(2)}`} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue by Method</CardTitle>
            <CardDescription>Share of completed payments</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            {loading ? (
              <Skeleton className="h-44 w-44 rounded-full" />
            ) : methodDonut.length === 0 ? (
              <p className="py-10 text-sm text-subtle">No payments yet</p>
            ) : (
              <DonutChart data={methodDonut} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upload Traffic</CardTitle>
            <CardDescription>GB per day (sample data)</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart data={uploadBars} height={180} formatValue={v => `${v.toFixed(1)} GB`} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Download Traffic</CardTitle>
            <CardDescription>GB per day (sample data)</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart data={downloadBars} height={180} formatValue={v => `${v.toFixed(1)} GB`} />
          </CardContent>
        </Card>
      </div>

      {/* Device status */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Device Status</CardTitle>
          <CardDescription>Live fleet overview</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          ) : d.length === 0 ? (
            <p className="text-sm text-subtle">No devices registered</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {d.map(device => (
                <div
                  key={device.id}
                  className="flex items-center justify-between rounded-xl border border-line/70 bg-field px-4 py-3 transition-colors hover:bg-hover/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        device.status === 'online' ? 'bg-emerald-500' : device.status === 'offline' ? 'bg-red-500' : 'bg-amber-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{device.name}</p>
                      <p className="truncate text-xs text-subtle">{device.vendor} · {device.model}</p>
                    </div>
                  </div>
                  <Badge variant={device.status === 'online' ? 'success' : device.status === 'offline' ? 'danger' : 'warning'} dot>
                    {device.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
