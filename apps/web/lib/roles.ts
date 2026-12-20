// Role-based access control for the console.
//
//   admin  — full platform: every module, read + write
//   agent  — reseller: vouchers, customers, their sales & reports; no infra/config
//   viewer — monitoring: can browse most modules, but cannot change anything

export type Role = 'admin' | 'agent' | 'viewer' | 'superadmin';

const ACCESS: Record<Role, string[]> = {
  superadmin: ['/dashboard', '/admin'],
  admin: [
    '/dashboard',
    '/dashboard/sites',
    '/dashboard/devices',
    '/dashboard/vouchers',
    '/dashboard/packages',
    '/dashboard/customers',
    '/dashboard/agents',
    '/dashboard/payments',
    '/dashboard/reports',
    '/dashboard/settings',
  ],
  agent: [
    '/dashboard',
    '/dashboard/vouchers',
    '/dashboard/customers',
    '/dashboard/payments',
    '/dashboard/reports',
  ],
  viewer: [
    '/dashboard',
    '/dashboard/sites',
    '/dashboard/devices',
    '/dashboard/vouchers',
    '/dashboard/customers',
    '/dashboard/payments',
    '/dashboard/reports',
  ],
};

// Collections an agent may NOT mutate even if they could reach them
export const AGENT_READ_ONLY_COLLECTIONS = ['devices', 'sites', 'packages', 'agents'];

export function getRole(): Role {
  if (typeof window === 'undefined') return 'admin';
  try {
    const raw = localStorage.getItem('user');
    const role = raw ? (JSON.parse(raw) as { role?: string }).role : undefined;
    return normalizeRole(role);
  } catch {
    return 'admin';
  }
}

export function normalizeRole(role: string | undefined | null): Role {
  return role === 'agent' || role === 'viewer' || role === 'superadmin' ? role : 'admin';
}

export function canAccessPath(role: Role, pathname: string): boolean {
  if (role === 'superadmin') return true;
  return ACCESS[role].some(href =>
    href === '/dashboard'
      ? pathname === '/dashboard'
      : pathname === href || pathname.startsWith(`${href}/`),
  );
}

export function canWrite(role: Role): boolean {
  return role !== 'viewer';
}

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrator',
  agent: 'Sales Agent',
  viewer: 'Viewer',
  superadmin: 'Super Admin',
};

export const ROLE_BADGE_VARIANT: Record<Role, 'brand' | 'success' | 'default'> = {
  admin: 'brand',
  agent: 'success',
  viewer: 'default',
  superadmin: 'brand',
};
