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
  Zap,
  Search,
  Bell,
  Menu,
  X,
  FlaskConical,
} from 'lucide-react';
import { clearAuth, getStoredUser, getToken } from '@/lib/api';
import type { User } from '@/lib/types';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { DemoToolbar } from '@/components/demo/DemoToolbar';
import { canAccessPath, normalizeRole, ROLE_BADGE_VARIANT, ROLE_LABEL, type Role } from '@/lib/roles';
import { Badge } from '@/components/ui/Badge';
import { ShieldAlert } from 'lucide-react';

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
  {
    label: 'Lab',
    items: [{ href: '/demo', label: 'Demo Console', icon: FlaskConical }],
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
    <nav className="mt-3 flex-1 space-y-5 overflow-y-auto px-3">
      {sections.map((section) => (
        <div key={section.label}>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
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
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all duration-150 ${
                    active
                      ? 'bg-brand-500/15 text-foreground ring-1 ring-inset ring-brand-500/25'
                      : 'text-muted hover:bg-hover hover:text-foreground'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-brand-400 to-violet-500 shadow-glow-sm" />
                  )}
                  <Icon
                    size={17}
                    className={
                      active
                        ? 'text-brand-500 dark:text-brand-300'
                        : 'text-subtle transition-colors group-hover:text-muted'
                    }
                  />
                  {item.label}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse-dot" />
                  )}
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
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 via-brand-600 to-violet-600 shadow-glow-sm">
        <span className="absolute inset-0 rounded-xl shadow-inner-hi" />
        <Zap size={17} className="text-white" fill="currentColor" />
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

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setUser(getStoredUser());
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
    router.push('/login');
  };

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 shadow-glow">
            <Zap size={22} className="text-white" fill="currentColor" />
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line/70 bg-sidebar backdrop-blur-2xl lg:flex">
        <SidebarBrand />
        <NavContent pathname={pathname} role={role} />
        <div className="border-t border-line/70 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-raised/50 px-2.5 py-2.5 ring-1 ring-inset ring-line/50">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-xs font-semibold text-white shadow-glow-sm">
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
            className="absolute inset-0 animate-fade-in bg-background/70 backdrop-blur-md"
            onClick={() => setNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 animate-slide-in-left flex-col border-r border-line bg-sidebar backdrop-blur-2xl">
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-line/60 bg-background/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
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
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-card text-muted shadow-sm backdrop-blur-md transition-colors hover:bg-raised hover:text-foreground"
            >
              <Bell size={16} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse-dot" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {allowed ? (
            children
          ) : (
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="flex max-w-sm flex-col items-center rounded-2xl border border-line bg-card p-8 text-center shadow-card backdrop-blur-xl">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300">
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

      {/* Floating demo controls (visible only in demo mode) */}
      <DemoToolbar />
    </div>
  );
}
