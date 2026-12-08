// Client-side demo layer — a simulated backend + auth that runs entirely in the
// browser, so the app can be explored end-to-end with no API server required.
//
// When demo mode is on, `api.*` calls (lib/api.ts) are routed through
// `demoRequest`, which reads/writes a seeded localStorage store.

import type {
  AuthTokens,
  Customer,
  Device,
  Package,
  Payment,
  User,
  Voucher,
} from './types';
import {
  mockAgents,
  mockDevices,
  mockPackages,
  mockSites,
} from './mock-data';
import { AGENT_READ_ONLY_COLLECTIONS, getRole } from './roles';

const DEMO_MODE_KEY = 'demo-mode';
const DEMO_STORE_KEY = 'demo-store';
export const DEMO_EVENT = 'demo:update';

// ---------------------------------------------------------------- personas

export interface DemoPersona {
  id: string;
  label: string;
  role: string;
  description: string;
  email: string;
  password: string;
  user: User;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'admin',
    label: 'Administrator',
    role: 'admin',
    description: 'Full access to every module and action',
    email: 'admin@hotspotcloud.com',
    password: 'password123',
    user: {
      id: 'demo-admin',
      email: 'admin@hotspotcloud.com',
      firstName: 'Demo',
      lastName: 'Admin',
      role: 'admin',
      tenantId: 'demo-tenant',
    },
  },
  {
    id: 'agent',
    label: 'Sales Agent',
    role: 'agent',
    description: 'Sells vouchers and tracks commissions',
    email: 'agent@hotspotcloud.com',
    password: 'agent123',
    user: {
      id: 'demo-agent',
      email: 'agent@hotspotcloud.com',
      firstName: 'Demo',
      lastName: 'Agent',
      role: 'agent',
      tenantId: 'demo-tenant',
    },
  },
  {
    id: 'viewer',
    label: 'Viewer',
    role: 'viewer',
    description: 'Read-only look at reports and fleet state',
    email: 'viewer@hotspotcloud.com',
    password: 'viewer123',
    user: {
      id: 'demo-viewer',
      email: 'viewer@hotspotcloud.com',
      firstName: 'Demo',
      lastName: 'Viewer',
      role: 'viewer',
      tenantId: 'demo-tenant',
    },
  },
];

// ------------------------------------------------------------------ store

export interface DemoActivity {
  id: string;
  ts: number;
  label: string;
  detail: string;
  tone: 'success' | 'info' | 'warning';
}

interface DemoStore {
  devices: Device[];
  sites: typeof mockSites;
  packages: Package[];
  vouchers: Voucher[];
  customers: Customer[];
  payments: Payment[];
  agents: typeof mockAgents;
  activity: DemoActivity[];
}

// Deterministic PRNG so seeded data looks natural but stable-ish per seed
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(rand: () => number, arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const uid = () => `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const voucherCode = (rand: () => number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(rand() * chars.length)]).join('');
  return `${seg()}-${seg()}`;
};

function seedStore(): DemoStore {
  const rand = mulberry32(20261208);
  const now = Date.now();

  const firstNames = ['Tendai', 'Chipo', 'Rudo', 'Takudzwa', 'Nyasha', 'Farai', 'Tapiwa', 'Rutendo'];
  const lastNames = ['Moyo', 'Ndlovu', 'Chikafu', 'Mukono', 'Dube', 'Sibanda', 'Zhou', 'Marowa'];
  const customers: Customer[] = Array.from({ length: 8 }, (_, i) => ({
    id: `cust-${i + 1}`,
    name: `${firstNames[i]} ${pick(rand, lastNames)}`,
    phone: `+26377${Math.floor(rand() * 9000000 + 1000000)}`,
    email: `${firstNames[i].toLowerCase()}.${lastNames[i].toLowerCase()}@mail.com`,
    status: rand() > 0.15 ? 'active' : 'suspended',
    totalSpent: Math.round(rand() * 4000) / 100 + 1,
    lastPurchaseAt: new Date(now - rand() * 20 * 86400000).toISOString(),
  }));

  const devices: Device[] = [
    ...mockDevices,
    {
      id: 'dev-5',
      name: 'Bulawayo AP',
      vendor: 'openwrt',
      model: 'GL-AR750S',
      ipAddress: '192.168.1.5',
      status: 'online',
      siteId: '1',
      lastSeenAt: new Date().toISOString(),
      uptimeSeconds: 172800,
      firmwareVersion: '22.03',
    },
    {
      id: 'dev-6',
      name: 'Victoria Falls Router',
      vendor: 'mikrotik',
      model: 'hAP ac²',
      ipAddress: '192.168.1.6',
      status: 'online',
      siteId: '2',
      lastSeenAt: new Date().toISOString(),
      uptimeSeconds: 96000,
      firmwareVersion: '7.14',
    },
  ];

  const methods = ['ecocash', 'onemoney', 'card', 'cash', 'innbucks', 'zipit'];
  const payments: Payment[] = [];
  for (let i = 0; i < 90; i++) {
    const daysAgo = Math.floor(rand() * 30);
    const pkg = pick(rand, mockPackages);
    const roll = rand();
    payments.push({
      id: `pay-${i + 1}`,
      customerId: pick(rand, customers).id,
      amount: pkg.price,
      currency: 'USD',
      paymentMethod: pick(rand, methods),
      status: roll < 0.8 ? 'completed' : roll < 0.92 ? 'pending' : 'failed',
      transactionId: `TXN${Math.floor(rand() * 9000000 + 1000000)}`,
      createdAt: new Date(now - daysAgo * 86400000 - rand() * 86400000).toISOString(),
    });
  }

  const statuses = ['active', 'unused', 'unused', 'unused', 'expired', 'revoked'];
  const vouchers: Voucher[] = Array.from({ length: 42 }, (_, i) => {
    const status = pick(rand, statuses);
    const pkg = pick(rand, mockPackages);
    return {
      id: `vou-${i + 1}`,
      code: voucherCode(rand),
      username: `user${i + 1}`,
      password: `pw${Math.floor(rand() * 9000 + 1000)}`,
      packageId: pkg.id,
      status,
      activatedAt: status === 'active' || status === 'expired' ? new Date(now - rand() * 5 * 86400000).toISOString() : null,
      expiresAt: status === 'active' ? new Date(now + rand() * 3 * 86400000).toISOString() : status === 'expired' ? new Date(now - rand() * 86400000).toISOString() : null,
      dataUsedMb: status === 'active' ? Math.floor(rand() * 1800) : status === 'expired' ? Math.floor(rand() * 4096) : 0,
      timeUsedMinutes: status === 'active' ? Math.floor(rand() * 600) : 0,
      maxDevices: pkg.maxDevices,
      devicesUsed: status === 'active' ? Math.ceil(rand() * pkg.maxDevices) : 0,
    };
  });

  return {
    devices,
    sites: mockSites,
    packages: mockPackages,
    vouchers,
    customers,
    payments,
    agents: mockAgents,
    activity: [
      { id: uid(), ts: now - 120000, label: 'Demo environment seeded', detail: 'Sample fleet, vouchers and 30 days of payments generated', tone: 'info' },
    ],
  };
}

export function getStore(): DemoStore {
  if (typeof window === 'undefined') return seedStore();
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {}
  const seeded = seedStore();
  saveStore(seeded);
  return seeded;
}

export function saveStore(store: DemoStore) {
  localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
  emitDemoEvent();
}

export function emitDemoEvent() {
  window.dispatchEvent(new Event(DEMO_EVENT));
}

export function resetDemoData() {
  requireWritable();
  const store = seedStore();
  saveStore(store);
  logActivity('Demo data reset', 'All entities regenerated from seed', 'warning');
  return store;
}

export function logActivity(label: string, detail: string, tone: DemoActivity['tone'] = 'success') {
  const store = getStore();
  store.activity = [{ id: uid(), ts: Date.now(), label, detail, tone }, ...store.activity].slice(0, 40);
  saveStore(store);
}

// ---------------------------------------------------------------- demo mode

export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(DEMO_MODE_KEY) === '1';
}

export function setDemoMode(on: boolean) {
  if (on) {
    localStorage.setItem(DEMO_MODE_KEY, '1');
    getStore(); // ensure seed exists
  } else {
    localStorage.removeItem(DEMO_MODE_KEY);
  }
  emitDemoEvent();
}

export function signInDemo(personaId: string): AuthTokens | null {
  const persona = DEMO_PERSONAS.find(p => p.id === personaId);
  if (!persona) return null;
  setDemoMode(true);
  const tokens: AuthTokens = {
    accessToken: `demo-token-${persona.id}`,
    refreshToken: `demo-refresh-${persona.id}`,
    user: persona.user,
  };
  // write through api.ts helpers without a circular import
  localStorage.setItem('token', tokens.accessToken);
  localStorage.setItem('refreshToken', tokens.refreshToken);
  localStorage.setItem('user', JSON.stringify(tokens.user));
  logActivity('Signed in', `${persona.label} session started`, 'info');
  return tokens;
}

// ------------------------------------------------------- simulated actions

const delay = (ms = 400 + Math.random() * 500) => new Promise(r => setTimeout(r, ms));

function requireWritable() {
  const role = getRole();
  if (role === 'viewer') throw new Error('Read-only account: viewers cannot modify data');
}

export async function simPayment(): Promise<Payment> {
  requireWritable();
  const store = getStore();
  const customer = pick(Math.random, store.customers);
  const pkg = pick(Math.random, store.packages);
  const method = pick(Math.random, ['ecocash', 'onemoney', 'card', 'cash', 'innbucks', 'zipit']);
  await delay();
  const payment: Payment = {
    id: uid(),
    customerId: customer.id,
    amount: pkg.price,
    currency: 'USD',
    paymentMethod: method,
    status: 'completed',
    transactionId: `TXN${Math.floor(Math.random() * 9000000 + 1000000)}`,
    createdAt: new Date().toISOString(),
  };
  store.payments.unshift(payment);
  customer.totalSpent = Math.round((customer.totalSpent + payment.amount) * 100) / 100;
  customer.lastPurchaseAt = payment.createdAt;
  saveStore(store);
  logActivity('Payment received', `${customer.name} paid $${payment.amount.toFixed(2)} via ${method}`);
  return payment;
}

export async function simVouchers(count = 10): Promise<Voucher[]> {
  requireWritable();
  const store = getStore();
  const pkg = pick(Math.random, store.packages);
  await delay();
  const created: Voucher[] = Array.from({ length: count }, () => ({
    id: uid(),
    code: voucherCode(Math.random),
    username: '',
    password: '',
    packageId: pkg.id,
    status: 'unused',
    activatedAt: null,
    expiresAt: null,
    dataUsedMb: 0,
    timeUsedMinutes: 0,
    maxDevices: pkg.maxDevices,
    devicesUsed: 0,
  }));
  store.vouchers = [...created, ...store.vouchers];
  saveStore(store);
  logActivity('Vouchers generated', `${count} × "${pkg.name}" codes created`);
  return created;
}

export async function simOutage(): Promise<Device> {
  requireWritable();
  const store = getStore();
  const online = store.devices.filter(d => d.status === 'online');
  const target = pick(Math.random, online.length ? online : store.devices);
  await delay();
  target.status = target.status === 'online' ? 'offline' : 'online';
  target.lastSeenAt = new Date().toISOString();
  saveStore(store);
  logActivity(
    target.status === 'offline' ? 'Device went offline' : 'Device back online',
    `${target.name} is now ${target.status}`,
    target.status === 'offline' ? 'warning' : 'success',
  );
  return target;
}

export async function simActivityBurst(): Promise<void> {
  await simPayment();
  await simVouchers(5);
  await simOutage();
  logActivity('Activity burst complete', 'Payment + vouchers + device event simulated', 'info');
}

// ------------------------------------------------------------ fake backend

interface DemoRequestOptions {
  method?: string;
  body?: string;
}

export async function demoRequest<T>(path: string, options: DemoRequestOptions = {}): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : undefined;
  const clean = path.split('?')[0].replace(/\/+$/, '');
  const parts = clean.split('/').filter(Boolean);
  const store = getStore();
  const latency = 120 + Math.random() * 220;
  await delay(latency);

  // ---- role enforcement (mirrors what a real backend would do)
  const role = getRole();
  if (method !== 'GET' && parts[0] !== 'auth') {
    if (role === 'viewer') {
      throw new Error('Read-only account: viewers cannot modify data');
    }
    if (role === 'agent' && AGENT_READ_ONLY_COLLECTIONS.includes(parts[0])) {
      throw new Error('Agents cannot modify infrastructure resources');
    }
  }

  // ---- auth
  if (parts[0] === 'auth') {
    if (parts[1] === 'login' || parts[1] === 'register') {
      const email: string = body?.email ?? '';
      const persona = DEMO_PERSONAS.find(p => p.email === email) ?? DEMO_PERSONAS[0];
      const tokens: AuthTokens = {
        accessToken: `demo-token-${persona.id}`,
        refreshToken: `demo-refresh-${persona.id}`,
        user:
          parts[1] === 'register'
            ? { ...persona.user, email, firstName: body?.firstName ?? 'Demo', lastName: body?.lastName ?? 'User' }
            : persona.user,
      };
      localStorage.setItem('token', tokens.accessToken);
      localStorage.setItem('refreshToken', tokens.refreshToken);
      localStorage.setItem('user', JSON.stringify(tokens.user));
      return tokens as T;
    }
  }

  // ---- special routes
  if (parts[0] === 'payments' && parts[2] === 'confirm' && method === 'POST') {
    const p = store.payments.find(x => x.id === parts[1]);
    if (p) p.status = 'completed';
    saveStore(store);
    return p as T;
  }
  if (parts[0] === 'vouchers' && parts[1] === 'bulk' && method === 'POST') {
    const count = Math.min(body?.count ?? 10, 500);
    const pkg = store.packages.find(x => x.id === body?.packageId) ?? store.packages[0];
    const created: Voucher[] = Array.from({ length: count }, () => ({
      id: uid(),
      code: voucherCode(Math.random),
      username: '',
      password: '',
      packageId: pkg.id,
      status: 'unused',
      activatedAt: null,
      expiresAt: null,
      dataUsedMb: 0,
      timeUsedMinutes: 0,
      maxDevices: pkg.maxDevices,
      devicesUsed: 0,
    }));
    store.vouchers = [...created, ...store.vouchers];
    saveStore(store);
    logActivity('Vouchers generated', `${count} × "${pkg.name}" codes created`);
    return created as T;
  }

  // ---- generic collections
  const collections = ['devices', 'sites', 'packages', 'vouchers', 'customers', 'payments', 'agents'] as const;
  const coll = parts[0] as (typeof collections)[number];
  if (!collections.includes(coll)) {
    throw new Error(`Demo API: unknown route ${method} ${clean}`);
  }
  const list = store[coll] as { id: string }[];
  const id = parts[1];

  if (method === 'GET' && !id) return list as T;
  if (method === 'GET' && id) return (list.find(x => x.id === id) ?? null) as T;

  if (method === 'POST' && !id) {
    const created = { id: uid(), status: coll === 'devices' ? 'online' : 'active', ...body };
    (store[coll] as unknown[]).unshift(created);
    saveStore(store);
    return created as T;
  }

  if (method === 'DELETE' && id) {
    (store as unknown as Record<string, { id: string }[]>)[coll] = list.filter(x => x.id !== id);
    saveStore(store);
    return undefined as T;
  }

  if ((method === 'PUT' || method === 'PATCH') && id) {
    const item = list.find(x => x.id === id);
    if (item) Object.assign(item, body);
    saveStore(store);
    return item as T;
  }

  throw new Error(`Demo API: unhandled ${method} ${clean}`);
}
