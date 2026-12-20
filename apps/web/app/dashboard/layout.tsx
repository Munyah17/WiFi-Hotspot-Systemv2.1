'use client';

import { ReactNode, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MapPin,
  Router,
  Ticket,
  Package,
  Users,
  Briefcase,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Wifi,
  Search,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import {
  clearAuth,
  getImpersonation,
  getStoredUser,
  getToken,
  stopImpersonation,
  type ImpersonationSession,
} from '@/lib/api';
import type { User } from '@/lib/types';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { canAccessPath, normalizeRole, ROLE_BADGE_VARIANT, ROLE_LABEL, type Role } from '@/lib/roles';
import { Badge } from '@/components/ui/Badge';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

const navSections = [
  {
    label: 'Overview',
    items: [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Network',
    items: [
      { href: '/dashboard/sites', label: 'Sites', icon: MapPin },
      { href: '/dashboard/devices', label: 'Devices', icon: Router },
      { href: '/dashboard/vouchers', label: 'Vouchers', icon: Ticket },
      { href: '/dashboard/packages', label: 'Packages', icon: Package },
    ],
  },
  {
    label: 'People',
    items: [
      { href: '/dashboard/customers', label: 'Customers', icon: Users },
      { href: '/dashboard/agents', label: 'Agents', icon: Briefcase },
    ],
  },
  {
    label: 'Business',
    items: [
      { href: '/dashboard/payments', label: 'Payments', icon: Wallet },
      { href: '/dashboard/reports', label: 'Reports', icon: BarChart3 },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function NavContent({
  pathname,
  role,
  onNavigate,
}: {
  pathname: string;
  role: Role;
  onNavigate?: () => void;
}) {
  const sections = navSections
    .map(s => ({ ...s, items: s.items.filter(i => canAccessPath(role, i.href)) }))
    .filter(s => s.items.length > 0);

  return (
    <nav className="mt-2 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-subtle">
            {section.label}
          </p>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const active =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'text-muted hover:bg-hover hover:text-foreground'
                  }`}
                >
                  <Icon
                    size={17}
                    className={
                      active
                        ? 'text-brand-600 dark:text-brand-300'
                        : 'text-subtle transition-colors group-hover:text-muted'
                    }
                  />
                  {item.label}
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarBrand() {
  return (
    <div className="flex h-16 items-center gap-2.5 px-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
        <Wifi size={17} className="text-white" />
      </div>
      <div className="flex flex-col">
        <span className="font-display text-[15px] font-semibold leading-tight tracking-tight text-foreground">
          HotspotCloud
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-subtle">
          Control Panel
        </span>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [impersonating, setImpersonating] = useState<ImpersonationSession | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setUser(getStoredUser());
    setImpersonating(getImpersonation());
    setAuthorized(true);
  }, [router]);

  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  const role = normalizeRole(user?.role);
  const allowed = canAccessPath(role, pathname);

  useEffect(() => {
    if (authorized && !allowed) {
      router.replace('/dashboard');
    }
  }, [authorized, allowed, router]);

  const handleLogout = () => {
    clearAuth();
    stopImpersonation();
    router.push('/login');
  };

  const exitSuperiorSession = () => {
    stopImpersonation();
    router.push('/admin');
  };

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 shadow-sm">
            <Wifi size={22} className="text-white" />
          </div>
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
        </div>
      </div>
    );
  }

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || user.email[0].toUpperCase()
    : '?';

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-sidebar lg:flex">
        <SidebarBrand />
        <NavContent pathname={pathname} role={role} />
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">
                {user ? `${user.firstName} ${user.lastName}`.trim() || user.email : '…'}
              </p>
              <div className="mt-0.5">
                <Badge variant={ROLE_BADGE_VARIANT[role]}>{ROLE_LABEL[role]}</Badge>
              </div>
            </div>
            <button
              onClick={handleLogout}
              aria-label="Log out"
              className="rounded-lg p-1.5 text-subtle transition-colors hover:bg-hover hover:text-foreground"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 animate-slide-in-left flex-col border-r border-line bg-sidebar">
            <div className="flex items-center justify-between pr-3">
              <SidebarBrand />
              <button
                onClick={() => setNavOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-subtle hover:bg-hover hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>
            <NavContent pathname={pathname} role={role} onNavigate={() => setNavOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-screen flex-1 flex-col lg:ml-64">
        {impersonating && (
          <div className="sticky top-0 z-40 flex items-center justify-center gap-3 border-b border-amber-300/60 bg-amber-50 px-4 py-2 text-[12.5px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <ShieldCheck size={14} className="shrink-0" />
            <span>
              <span className="font-semibold">Superior session</span> — viewing{' '}
              <span className="font-semibold">{impersonating.tenantName}</span> as tenant
            </span>
            <button
              onClick={exitSuperiorSession}
              className="ml-2 inline-flex items-center gap-1 rounded-md border border-amber-300 bg-card px-2.5 py-1 text-[11.5px] font-medium text-amber-800 shadow-sm transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20"
            >
              Exit to Super Admin
            </button>
          </div>
        )}
        <header
          className={`sticky z-20 flex h-16 items-center justify-between gap-3 border-b border-line bg-background/80 px-4 backdrop-blur-sm sm:px-6 lg:px-8 ${
            impersonating ? 'top-9' : 'top-0'
          }`}
        >
          <div className="flex items-center gap-2">
            <button
              onClick={() => setNavOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-muted transition-colors hover:bg-hover hover:text-foreground lg:hidden"
            >
              <Menu size={18} />
            </button>
            <div className="relative hidden w-72 md:block">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
              />
              <input
                type="search"
                placeholder="Search anything…"
                className="w-full rounded-lg border border-line bg-field py-2 pl-10 pr-12 text-[13px] text-foreground shadow-sm placeholder:text-subtle focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-line bg-raised px-1.5 py-0.5 text-[10px] font-medium text-subtle">
                ⌘K
              </kbd>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <button
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-card text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground"
            >
              <Bell size={16} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand-500" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {allowed ? (
            children
          ) : (
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="flex max-w-sm flex-col items-center rounded-xl border border-line bg-card p-8 text-center shadow-card">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-500 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30">
                  <ShieldAlert size={22} />
                </div>
                <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
                  Restricted area
                </h2>
                <p className="mt-1.5 text-sm text-muted">
                  The <span className="font-medium text-foreground">{ROLE_LABEL[role]}</span> role
                  doesn't have access to this section. Redirecting you back…
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
