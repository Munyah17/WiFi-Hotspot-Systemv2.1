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
} from '@/lib/api';
import {
  ShieldCheck, Building2, Users, Clock3, Ban, Wallet, Eye,
  LogOut, Loader2, PauseCircle, PlayCircle, History,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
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
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [audit, setAudit] = useState<{ id: string; tenantName: string; startedAt: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const refresh = async () => {
    const [o, t, a] = await Promise.all([
      adminApi.overview(),
      adminApi.tenants(),
      adminApi.impersonations(),
    ]);
    setOverview(o);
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

  const signOut = () => {
    clearSuperAdminAuth();
    router.push('/admin/login');
  };

  const fmt = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 size={24} className="animate-spin text-brand-500" />
      </div>
    );
  }

  const stats = [
    { label: 'Tenants', value: overview?.totalTenants ?? 0, icon: Building2 },
    { label: 'Trialing', value: overview?.trialing ?? 0, icon: Clock3 },
    { label: 'Active', value: overview?.active ?? 0, icon: Users },
    { label: 'Suspended', value: overview?.suspended ?? 0, icon: Ban },
    { label: 'MRR (USD)', value: `$${overview?.mrrUsd ?? 0}`, icon: Wallet },
  ];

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
                Super Admin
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

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map(s => (
            <div key={s.label} className="rounded-xl border border-line bg-card p-4 shadow-card">
              <div className="flex items-center gap-2 text-subtle">
                <s.icon size={14} />
                <span className="text-[11px] font-medium uppercase tracking-wide">{s.label}</span>
              </div>
              <div className="mt-2 font-display text-[24px] font-semibold tracking-tight tnum">{s.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-line bg-card shadow-card">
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
                    <td className="px-5 py-3.5 font-medium text-foreground">{t.name}</td>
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

        {audit.length > 0 && (
          <div className="mt-8 rounded-xl border border-line bg-card p-5 shadow-card">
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
    </div>
  );
}
