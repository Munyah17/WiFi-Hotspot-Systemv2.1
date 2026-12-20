'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  adminApi,
  getSuperAdminUser,
  getSuperAdminToken,
  startImpersonation,
  clearSuperAdminAuth,
  ApiError,
  type AdminTenant,
  type AdminOverview,
  type AdminHealth,
  type AdminTrial,
  type AdminTenantDetail,
} from '@/lib/api';
import {
  ShieldCheck, Building2, Clock3, Ban, Wallet, Eye,
  LogOut, Loader2, PauseCircle, PlayCircle, History, Wifi,
  Ticket, CreditCard, ShieldAlert, Activity, Server, ChevronRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { DetailList, DetailRow } from '@/components/ui/DetailRow';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const planBadge: Record<string, 'brand' | 'success' | 'default' | 'warning'> = {
  trial: 'warning',
  basic: 'default',
  business: 'brand',
  enterprise: 'brand',
  lifetime: 'success',
  custom: 'success',
};

const statusBadge: Record<AdminTenant['status'], 'success' | 'warning' | 'danger'> = {
  active: 'success',
  trialing: 'warning',
  suspended: 'danger',
};

export default function AdminPortalPage() {
  const router = useRouter();
  const [saUser, setSaUser] = useState<{ firstName?: string; email?: string } | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [trials, setTrials] = useState<AdminTrial[]>([]);
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [audit, setAudit] = useState<{ id: string; tenantName: string; startedAt: string }[]>([]);
  const [inspecting, setInspecting] = useState<AdminTenantDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const refresh = async () => {
    const [o, h, tr, t, a] = await Promise.all([
      adminApi.overview(),
      adminApi.health(),
      adminApi.trials(),
      adminApi.tenants(),
      adminApi.impersonations(),
    ]);
    setOverview(o);
    setHealth(h);
    setTrials(tr);
    setTenants(t);
    setAudit(a.slice(0, 8));
  };

  useEffect(() => {
    if (!getSuperAdminToken()) {
      router.replace('/admin/login');
      return;
    }
    setSaUser(getSuperAdminUser());
    refresh()
      .catch(e => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          clearSuperAdminAuth();
          router.replace('/admin/login');
        } else {
          setError(e instanceof ApiError ? e.message : 'Failed to load platform data');
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  const viewAsTenant = async (t: AdminTenant) => {
    setBusyId(t.tenantId);
    setError('');
    try {
      const res = await adminApi.impersonate(t.tenantId);
      startImpersonation(res, { tenantId: res.tenant.tenantId, name: res.tenant.name });
      router.push('/dashboard');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not start View as Tenant');
      setBusyId(null);
    }
  };

  const toggleStatus = async (t: AdminTenant) => {
    setBusyId(t.tenantId);
    setError('');
    try {
      await adminApi.setTenantStatus(t.tenantId, t.status === 'suspended' ? 'active' : 'suspended');
      await refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const inspect = async (t: AdminTenant) => {
    try {
      setInspecting(await adminApi.tenantDetail(t.tenantId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load tenant detail');
    }
  };

  const signOut = () => {
    clearSuperAdminAuth();
    router.push('/admin/login');
  };

  const fmt = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  const uptime = (s: number) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 size={24} className="animate-spin text-brand-500" />
      </div>
    );
  }

  const p = overview?.platform;
  const kpis = [
    { label: 'MRR', value: `$${overview?.mrrUsd ?? 0}`, sub: `${overview?.lifetimeTenants ?? 0} lifetime`, icon: Wallet },
    { label: 'Tenants', value: overview?.totalTenants ?? 0, sub: `+${overview?.signups7d ?? 0} this week`, icon: Building2 },
    { label: 'Devices online', value: `${p?.devices.online ?? 0}/${p?.devices.total ?? 0}`, sub: `${p?.devices.degraded ?? 0} degraded`, icon: Wifi },
    { label: 'Payments (30d)', value: `$${(p?.payments.volume30dUsd ?? 0).toFixed(0)}`, sub: `${p?.payments.last30d ?? 0} txns`, icon: CreditCard },
    { label: 'Vouchers', value: p?.vouchers.total ?? 0, sub: `${p?.vouchers.active ?? 0} active`, icon: Ticket },
    { label: 'Trial blocks', value: p?.trials.blockedClaims ?? 0, sub: `${p?.trials.registeredDevices ?? 0} devices locked`, icon: ShieldAlert },
  ];

  const integration = (ok: boolean, label: string) => (
    <div className="flex items-center justify-between py-2">
      <span className="text-[13px] text-muted">{label}</span>
      <Badge variant={ok ? 'success' : 'warning'}>{ok ? 'Configured' : 'Not set'}</Badge>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
              <ShieldCheck size={17} className="text-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-[15px] font-semibold leading-tight tracking-tight">
                HotspotCloud Platform
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
                Operations Console
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-[12.5px] text-muted sm:block">
              {saUser?.firstName} · {saUser?.email}
            </span>
            <ThemeToggle />
            <button
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12.5px] font-medium text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground"
            >
              <LogOut size={13} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}

        {/* ── Platform KPIs ─────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {kpis.map(s => (
            <div key={s.label} className="rounded-xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center gap-2 text-subtle">
                <s.icon size={14} />
                <span className="text-[11px] font-medium uppercase tracking-wide">{s.label}</span>
              </div>
              <div className="mt-2 font-display text-[24px] font-semibold tracking-tight tnum">{s.value}</div>
              <div className="text-[11px] text-subtle">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* ── Health + plan mix ─────────────────────────────────────── */}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-line bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight">
              <Activity size={15} className="text-subtle" /> Platform health
            </h2>
            <div className="mt-2 divide-y divide-line/50">
              {integration(health?.integrations.stripe ?? false, 'Stripe payments')}
              {integration(health?.integrations.stripeWebhook ?? false, 'Stripe webhook')}
              {integration(health?.integrations.paynow ?? false, 'Paynow Zimbabwe')}
              {integration(health?.integrations.supabase ?? false, 'Supabase persistence')}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3 text-[12px] text-subtle">
              <span className="flex items-center gap-1.5"><Server size={12} /> Storage: {health?.storage ?? '—'}</span>
              <span>Uptime: {health ? uptime(health.uptimeSeconds) : '—'}</span>
            </div>
            {health?.apiPublicUrl && (
              <p className="mt-2 font-mono text-[11px] text-subtle">API: {health.apiPublicUrl}</p>
            )}
          </div>

          <div className="rounded-xl border border-line bg-card p-5 shadow-card">
            <h2 className="font-display text-[15px] font-semibold tracking-tight">Plan distribution</h2>
            <div className="mt-4 space-y-2.5">
              {Object.entries(overview?.planDistribution ?? {}).map(([plan, n]) => {
                const total = overview?.totalTenants || 1;
                const pct = Math.round((n / total) * 100);
                return (
                  <div key={plan} className="flex items-center gap-3">
                    <span className="w-20 text-[12.5px] capitalize text-muted">{plan}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-12 text-right text-[12.5px] text-subtle tnum">{n} · {pct}%</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line/70 pt-3 text-center text-[11.5px]">
              <div><span className="tnum font-semibold text-foreground">{overview?.trialing}</span><br /><span className="text-subtle">Trialing</span></div>
              <div><span className="tnum font-semibold text-foreground">{overview?.active}</span><br /><span className="text-subtle">Active</span></div>
              <div><span className="tnum font-semibold text-foreground">{overview?.suspended}</span><br /><span className="text-subtle">Suspended</span></div>
            </div>
          </div>
        </div>

        {/* ── Trials feed ───────────────────────────────────────────── */}
        <div className="mt-6 overflow-hidden rounded-xl border border-line bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight">
              <Clock3 size={15} className="text-subtle" /> Trials
            </h2>
            <span className="text-[12px] text-subtle">
              {p?.trials.registeredDevices ?? 0} devices registered · {p?.trials.blockedClaims ?? 0} re-trial attempts blocked
            </span>
          </div>
          {trials.length === 0 ? (
            <p className="px-5 py-6 text-[13px] text-subtle">No trial tenants right now.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line/70 text-[11px] uppercase tracking-wide text-subtle">
                    <th className="px-5 py-3 font-medium">Tenant</th>
                    <th className="px-5 py-3 font-medium">Owner</th>
                    <th className="px-5 py-3 font-medium">Ends</th>
                    <th className="px-5 py-3 font-medium">Days left</th>
                    <th className="px-5 py-3 font-medium">State</th>
                  </tr>
                </thead>
                <tbody>
                  {trials.map(t => (
                    <tr key={t.tenantId} className="border-b border-line/50 last:border-0 hover:bg-hover/50">
                      <td className="px-5 py-3 font-medium text-foreground">{t.tenantName}</td>
                      <td className="px-5 py-3 text-muted">{t.ownerEmail}</td>
                      <td className="px-5 py-3 text-muted tnum">{fmt(t.endsAt)}</td>
                      <td className="px-5 py-3 tnum font-medium text-foreground">{t.daysRemaining}</td>
                      <td className="px-5 py-3">
                        {t.expired
                          ? <Badge variant="danger">Expired</Badge>
                          : t.daysRemaining <= 3
                            ? <Badge variant="warning">Expiring</Badge>
                            : <Badge variant="success">Running</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Tenants ───────────────────────────────────────────────── */}
        <div className="mt-6 overflow-hidden rounded-xl border border-line bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
            <h2 className="font-display text-[15px] font-semibold tracking-tight">Tenants</h2>
            <span className="text-[12px] text-subtle">{tenants.length} accounts</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line/70 text-[11px] uppercase tracking-wide text-subtle">
                  <th className="px-5 py-3 font-medium">Tenant</th>
                  <th className="px-5 py-3 font-medium">Owner</th>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Joined</th>
                  <th className="px-5 py-3 font-medium">Last login</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map(t => (
                  <tr key={t.tenantId} className="border-b border-line/50 last:border-0 hover:bg-hover/50">
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => inspect(t)}
                        className="group inline-flex items-center gap-1 font-medium text-foreground hover:text-brand-600"
                      >
                        {t.name}
                        <ChevronRight size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-muted">{t.ownerEmail}</td>
                    <td className="px-5 py-3.5">
                      <Badge variant={planBadge[t.plan] ?? 'default'}>{t.plan}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadge[t.status]}>{t.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-muted tnum">{fmt(t.createdAt)}</td>
                    <td className="px-5 py-3.5 text-muted tnum">{fmt(t.lastLoginAt)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => viewAsTenant(t)}
                          disabled={busyId === t.tenantId || t.status === 'suspended'}
                          title="Sign into this tenant's console (superior session)"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[12px] font-medium text-white shadow-sm transition-colors hover:bg-brand-500 disabled:opacity-40"
                        >
                          {busyId === t.tenantId ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Eye size={13} />
                          )}
                          View as Tenant
                        </button>
                        <button
                          onClick={() => toggleStatus(t)}
                          disabled={busyId === t.tenantId}
                          title={t.status === 'suspended' ? 'Reactivate tenant' : 'Suspend tenant'}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-medium text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground disabled:opacity-40"
                        >
                          {t.status === 'suspended' ? (
                            <><PlayCircle size={13} className="text-emerald-500" /> Activate</>
                          ) : (
                            <><PauseCircle size={13} className="text-amber-500" /> Suspend</>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Audit ─────────────────────────────────────────────────── */}
        {audit.length > 0 && (
          <div className="mt-6 rounded-xl border border-line bg-card p-5 shadow-card">
            <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold tracking-tight">
              <History size={15} className="text-subtle" /> Recent View-as-Tenant sessions
            </h2>
            <ul className="mt-3 divide-y divide-line/50 text-[13px]">
              {audit.map(a => (
                <li key={a.id} className="flex items-center justify-between py-2.5">
                  <span className="text-foreground">{a.tenantName}</span>
                  <span className="text-subtle tnum">
                    {new Date(a.startedAt).toLocaleString(undefined, {
                      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {/* ── Tenant inspector ────────────────────────────────────────── */}
      <Modal isOpen={!!inspecting} onClose={() => setInspecting(null)} title={inspecting?.tenant.name || 'Tenant'}>
        {inspecting && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant={planBadge[inspecting.tenant.plan] ?? 'default'}>{inspecting.tenant.plan}</Badge>
              <Badge variant={statusBadge[inspecting.tenant.status]}>{inspecting.tenant.status}</Badge>
              <Badge variant={inspecting.billing.status === 'trialing' ? 'warning' : 'success'}>
                billing: {inspecting.billing.status}
                {inspecting.billing.status === 'trialing' ? ` · ${inspecting.billing.daysRemaining}d left` : ''}
              </Badge>
            </div>
            <DetailList>
              <DetailRow label="Owner">{inspecting.tenant.ownerEmail}</DetailRow>
              <DetailRow label="Joined">{fmt(inspecting.tenant.createdAt)}</DetailRow>
              <DetailRow label="Last login">{fmt(inspecting.tenant.lastLoginAt)}</DetailRow>
              <DetailRow label="Devices">{inspecting.stats.online} online / {inspecting.stats.devices}</DetailRow>
              <DetailRow label="Customers">{inspecting.stats.customers}</DetailRow>
              <DetailRow label="Vouchers">{inspecting.stats.vouchers} · {inspecting.stats.active} active</DetailRow>
              <DetailRow label="Payments">{inspecting.stats.payments} · ${inspecting.stats.volumeUsd.toFixed(2)}</DetailRow>
              <DetailRow label="Support sessions">{inspecting.impersonations}</DetailRow>
            </DetailList>
            <div className="flex justify-end gap-2 pt-1">
              {inspecting.tenant.status !== 'suspended' && (
                <button
                  onClick={() => viewAsTenant(inspecting.tenant)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-[12.5px] font-medium text-white shadow-sm hover:bg-brand-500"
                >
                  <Eye size={13} /> View as Tenant
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
