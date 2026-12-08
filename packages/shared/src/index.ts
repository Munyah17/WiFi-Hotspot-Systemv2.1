export interface Tenant {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  country: string;
  currency: string;
  subscriptionPlan: string;
  subscriptionStatus: 'active' | 'trial' | 'past_due' | 'canceled';
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'manager' | 'agent' | 'customer';
  phone?: string;
  status: 'active' | 'suspended' | 'pending';
  createdAt: Date;
  updatedAt: Date;
}

export interface Site {
  id: string;
  tenantId: string;
  name: string;
  address?: string;
  city?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  status: 'online' | 'offline' | 'degraded';
  createdAt: Date;
  updatedAt: Date;
}

export interface Device {
  id: string;
  tenantId: string;
  siteId: string;
  name: string;
  vendor: 'mikrotik' | 'ruijie' | 'tplink' | 'wavlink' | 'openwrt';
  model: string;
  serialNumber?: string;
  macAddress?: string;
  ipAddress?: string;
  status: 'online' | 'offline' | 'degraded' | 'unknown';
  lastSeenAt?: Date;
  uptimeSeconds?: number;
  firmwareVersion?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Package {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  durationMinutes: number;
  price: number;
  currency: string;
  downloadSpeedKbps: number;
  uploadSpeedKbps: number;
  dataLimitMb?: number;
  maxDevices: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Voucher {
  id: string;
  tenantId: string;
  packageId: string;
  siteId?: string;
  agentId?: string;
  code: string;
  username: string;
  password: string;
  status: 'unused' | 'active' | 'expired' | 'revoked' | 'suspended';
  activatedAt?: Date;
  expiresAt?: Date;
  dataUsedMb: number;
  timeUsedMinutes: number;
  maxDevices: number;
  devicesUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Customer {
  id: string;
  tenantId: string;
  userId?: string;
  phone?: string;
  email?: string;
  name: string;
  status: 'active' | 'suspended' | 'blocked';
  totalSpent: number;
  lastPurchaseAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Session {
  id: string;
  tenantId: string;
  customerId: string;
  deviceId: string;
  voucherId?: string;
  sessionIdVendor?: string;
  ipAddress?: string;
  macAddress?: string;
  startedAt: Date;
  endedAt?: Date;
  durationSeconds?: number;
  uploadBytes: number;
  downloadBytes: number;
  status: 'active' | 'ended' | 'expired';
}

export interface Payment {
  id: string;
  tenantId: string;
  customerId: string;
  voucherId?: string;
  amount: number;
  currency: string;
  paymentMethod: 'ecocash' | 'onemoney' | 'card' | 'cash' | 'innbucks' | 'zipit';
  paymentProvider?: string;
  transactionId?: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Agent {
  id: string;
  tenantId: string;
  userId: string;
  name: string;
  phone?: string;
  commissionRate: number;
  balance: number;
  status: 'active' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLog {
  id: string;
  tenantId: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  changes?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export interface DeviceMetrics {
  id: string;
  deviceId: string;
  tenantId: string;
  recordedAt: Date;
  cpuUsage?: number;
  memoryUsage?: number;
  uptimeSeconds?: number;
  uploadBps?: number;
  downloadBps?: number;
  activeClients?: number;
  temperature?: number;
  rawData?: Record<string, unknown>;
}

export interface DeviceInterface {
  id: string;
  deviceId: string;
  tenantId: string;
  name: string;
  type: string;
  macAddress?: string;
  ipAddress?: string;
  status: 'up' | 'down' | 'disabled';
  speedMbps?: number;
  duplex?: 'half' | 'full';
  createdAt: Date;
  updatedAt: Date;
}

export interface DeviceClient {
  id: string;
  deviceId: string;
  tenantId: string;
  macAddress: string;
  ipAddress?: string;
  hostname?: string;
  connectedAt: Date;
  lastSeenAt?: Date;
  uploadBytes: number;
  downloadBytes: number;
  signalStrength?: number;
  vendorClientId?: string;
}
