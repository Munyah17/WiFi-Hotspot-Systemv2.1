// API response shapes (dates arrive as ISO strings)

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
  trialEndsAt?: string;
  /** Set when this session was minted by the super admin's View as Tenant. */
  superiorSession?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface Device {
  id: string;
  name: string;
  vendor: string;
  model: string;
  ipAddress?: string;
  macAddress?: string;
  serialNumber?: string;
  status: string;
  siteId?: string;
  lastSeenAt?: string | null;
  uptimeSeconds?: number;
  firmwareVersion?: string;
}

export interface Voucher {
  id: string;
  code: string;
  username: string;
  password?: string;
  packageId: string;
  status: string;
  activatedAt?: string | null;
  expiresAt?: string | null;
  dataUsedMb: number;
  timeUsedMinutes: number;
  maxDevices: number;
  devicesUsed: number;
}

export interface Package {
  id: string;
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
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  status: string;
  totalSpent: number;
  lastPurchaseAt?: string | null;
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  transactionId?: string;
  createdAt: string;
}

export interface Site {
  id: string;
  name: string;
  address?: string;
  city?: string;
  country?: string;
  status: string;
}
