import type { AuthTokens } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'user';

// Super admin session lives under its own keys so "View as Tenant" can swap
// the active token without destroying the superior session.
const SA_TOKEN_KEY = 'sa-token';
const SA_REFRESH_KEY = 'sa-refresh';
const SA_USER_KEY = 'sa-user';
const IMPERSONATION_KEY = 'impersonating';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setAuth(tokens: AuthTokens) {
  localStorage.setItem(TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(tokens.user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/* ---- Super admin session ---- */

export function setSuperAdminAuth(tokens: AuthTokens) {
  localStorage.setItem(SA_TOKEN_KEY, tokens.accessToken);
  localStorage.setItem(SA_REFRESH_KEY, tokens.refreshToken);
  localStorage.setItem(SA_USER_KEY, JSON.stringify(tokens.user));
}

export function getSuperAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(SA_TOKEN_KEY);
}

export function getSuperAdminUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SA_USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function clearSuperAdminAuth() {
  localStorage.removeItem(SA_TOKEN_KEY);
  localStorage.removeItem(SA_REFRESH_KEY);
  localStorage.removeItem(SA_USER_KEY);
}

/* ---- View as Tenant (impersonation / superior session) ---- */

export interface ImpersonationSession {
  tenantId: string;
  tenantName: string;
  startedAt: string;
}

export function startImpersonation(tokens: AuthTokens, tenant: { tenantId: string; name: string }) {
  setAuth(tokens);
  const session: ImpersonationSession = {
    tenantId: tenant.tenantId,
    tenantName: tenant.name,
    startedAt: new Date().toISOString(),
  };
  localStorage.setItem(IMPERSONATION_KEY, JSON.stringify(session));
}

export function getImpersonation(): ImpersonationSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(IMPERSONATION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function stopImpersonation() {
  clearAuth();
  localStorage.removeItem(IMPERSONATION_KEY);
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    clearAuth();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new ApiError(401, 'Unauthorized');
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.message) message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const authApi = {
  login: (identifier: string, password: string, mode: 'email' | 'username' = 'email') =>
    api.post<AuthTokens>(
      '/auth/login',
      mode === 'username' ? { username: identifier, password } : { email: identifier, password },
    ),
  register: (data: { email: string; password: string; firstName: string; lastName: string; tenantName: string }) =>
    api.post<AuthTokens>('/auth/register', data),
  forgotPassword: (email: string) =>
    api.post<{ ok: true; devResetUrl?: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    api.post<{ ok: true }>('/auth/reset-password', { token, password }),
  me: <T = unknown>() => api.get<T>('/auth/me'),
};

export interface CheckoutSession {
  reference: string;
  planId: string;
  tenantId: string;
  method: 'stripe' | 'paynow-ecocash' | 'paynow-hosted';
  amountUsd: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  redirectUrl?: string;
  instructions?: string;
  pollUrl?: string;
  createdAt: string;
}

export const billingApi = {
  trialStatus: () =>
    api.get<{ plan: string; status: string; endsAt: string | null; daysRemaining: number }>('/billing/trial'),
  stripeCheckout: (plan: string) =>
    api.post<CheckoutSession>('/checkout/stripe', { plan }),
  paynowHosted: (plan: string) =>
    api.post<CheckoutSession>('/checkout/paynow/hosted', { plan }),
  paynowEcocash: (plan: string, phone: string) =>
    api.post<CheckoutSession>('/checkout/paynow/ecocash', { plan, phone }),
  checkoutStatus: (reference: string) =>
    api.get<{ reference: string; status: string; instructions?: string }>(`/checkout/status/${reference}`),
};

/* ---- Super admin platform API (uses the superior session token) ---- */

export interface AdminTenant {
  tenantId: string;
  name: string;
  ownerEmail: string;
  ownerName?: string;
  plan: string;
  status: 'trialing' | 'active' | 'suspended';
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface AdminOverview {
  totalTenants: number;
  trialing: number;
  active: number;
  suspended: number;
  mrrUsd: number;
  lifetimeTenants: number;
  signups7d: number;
  planDistribution: Record<string, number>;
  impersonationSessions: number;
  platform: {
    devices: { total: number; online: number; offline: number; degraded: number };
    payments: { total: number; last30d: number; volume30dUsd: number };
    vouchers: { total: number; active: number; used: number; revoked: number };
    customers: { total: number };
    trials: {
      activeTrials: number;
      registeredDevices: number;
      blockedClaims: number;
      trials: AdminTrial[];
    };
  };
}

export interface AdminTrial {
  tenantId: string;
  endsAt: string;
  daysRemaining: number;
  expired: boolean;
  tenantName?: string;
  ownerEmail?: string;
}

export interface AdminHealth {
  uptimeSeconds: number;
  storage: string;
  integrations: {
    stripe: boolean;
    stripeWebhook: boolean;
    paynow: boolean;
    supabase: boolean;
  };
  apiPublicUrl: string | null;
  corsOrigin: string | null;
  impersonationSessions: number;
}

export interface AdminTenantDetail {
  tenant: AdminTenant;
  billing: { plan: string; status: string; endsAt: string | null; daysRemaining: number };
  stats: {
    devices: number; online: number; payments: number; volumeUsd: number;
    vouchers: number; active: number; customers: number;
  };
  impersonations: number;
}

export interface ImpersonationResponse extends AuthTokens {
  impersonationId: string;
  tenant: AdminTenant;
}

async function adminRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getSuperAdminToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.message) message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const adminApi = {
  overview: () => adminRequest<AdminOverview>('/admin/overview'),
  tenants: () => adminRequest<AdminTenant[]>('/admin/tenants'),
  impersonations: () =>
    adminRequest<{ id: string; tenantId: string; tenantName: string; startedAt: string }[]>(
      '/admin/impersonations',
    ),
  setTenantStatus: (tenantId: string, status: 'active' | 'suspended') =>
    adminRequest<AdminTenant>(`/admin/tenants/${tenantId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  impersonate: (tenantId: string) =>
    adminRequest<ImpersonationResponse>(`/admin/tenants/${tenantId}/impersonate`, {
      method: 'POST',
    }),
  health: () => adminRequest<AdminHealth>('/admin/health'),
  trials: () => adminRequest<AdminTrial[]>('/admin/trials'),
  tenantDetail: (tenantId: string) =>
    adminRequest<AdminTenantDetail>(`/admin/tenants/${tenantId}/detail`),
};
