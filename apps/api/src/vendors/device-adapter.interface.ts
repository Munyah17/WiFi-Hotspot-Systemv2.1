export interface DeviceCredentials {
  username: string;
  password: string;
  ipAddress?: string;
  /** TCP port override (defaults are vendor-specific). */
  port?: number;
  /** Force HTTPS on local devices (default true for cloud, false for local). */
  useHttps?: boolean;
  apiKey?: string;
  clientId?: string;
  clientSecret?: string;
  /** Cloud-hosted controllers: base URL or region host. */
  baseUrl?: string;
  /** TP-Link Omada cloud controller ID. */
  omadacId?: string;
  /** Cloud site/tenant identifier (Omada siteId, Ruijie groupId). */
  siteId?: string;
  /** Ruijie Cloud app credentials. */
  appId?: string;
  appSecret?: string;
  /** Cloud-keyed device identifier (Ruijie SN, Omada device MAC). */
  deviceSn?: string;
}

export interface DeviceStatus {
  online: boolean;
  lastSeenAt: Date;
  uptime?: number;
  firmwareVersion?: string;
  model?: string;
}

export interface DeviceMetrics {
  cpuUsage?: number;
  memoryUsage?: number;
  uptimeSeconds?: number;
  uploadBps?: number;
  downloadBps?: number;
  activeClients?: number;
  temperature?: number;
  rawData?: Record<string, unknown>;
}

export interface HotspotUser {
  id: string;
  username: string;
  password?: string;
  name?: string;
  status: 'active' | 'disabled' | 'expired';
  expiresAt?: Date;
  dataLimitMb?: number;
  timeLimitMinutes?: number;
  maxDevices?: number;
  /** Bind this login to a client MAC — the basis of voucher-free access. */
  macAddress?: string;
  /** Per-user rate cap in Kbps (applied both directions). */
  rateLimitKbps?: number;
  /** RouterOS user profile name (rate caps live on profiles, not users). */
  profileName?: string;
}

/** A voucher-free access grant applied directly to a client MAC. */
export interface AccessGrant {
  dataLimitMb?: number;
  rateLimitKbps?: number;
  /** Wall-clock duration of the grant, in days (fractions allowed). */
  durationDays?: number;
}

export interface Voucher {
  code: string;
  username: string;
  password: string;
  packageId: string;
  expiresAt?: Date;
  dataLimitMb?: number;
  timeLimitMinutes?: number;
  maxDevices?: number;
}

export interface NetworkInterface {
  name: string;
  type: string;
  macAddress?: string;
  ipAddress?: string;
  status: 'up' | 'down' | 'disabled';
  speedMbps?: number;
}

export interface Client {
  macAddress: string;
  ipAddress?: string;
  hostname?: string;
  connectedAt: Date;
  uploadBytes: number;
  downloadBytes: number;
}

export interface PingResult {
  host: string;
  sent: number;
  received: number;
  packetLoss: number;
  avgRtt?: string;
  minRtt?: string;
  maxRtt?: string;
}

export interface TracerouteResult {
  hops: { ttl: number; host: string; rtt: string }[];
}

export interface LogEntry {
  timestamp: Date;
  level: 'info' | 'warning' | 'error';
  message: string;
  source?: string;
}

export interface DeviceAdapter {
  // Connection
  connect(credentials: DeviceCredentials): Promise<void>;
  disconnect(): Promise<void>;

  // Monitoring
  getStatus(): Promise<DeviceStatus>;
  getMetrics(): Promise<DeviceMetrics>;
  getClients(): Promise<Client[]>;
  getInterfaces(): Promise<NetworkInterface[]>;

  // User Management
  createUser(user: HotspotUser): Promise<string>;
  updateUser(id: string, user: Partial<HotspotUser>): Promise<void>;
  deleteUser(id: string): Promise<void>;
  getUsers(): Promise<HotspotUser[]>;

  // Voucher Management
  createVoucher(voucher: Voucher): Promise<string>;
  activateVoucher(code: string): Promise<void>;
  revokeVoucher(code: string): Promise<void>;

  // MAC-based access — voucher-free entitlements bound to client hardware.
  grantAccess(macAddress: string, grant: AccessGrant): Promise<void>;
  revokeAccess(macAddress: string): Promise<void>;

  // Network Management
  reboot(): Promise<void>;
  backupConfig(): Promise<string>;
  restoreConfig(config: string): Promise<void>;

  // Diagnostics
  ping(target: string, count?: number): Promise<PingResult>;
  traceroute(target: string): Promise<TracerouteResult>;
  getLogs(): Promise<LogEntry[]>;
}
