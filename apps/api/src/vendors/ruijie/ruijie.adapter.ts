import { BaseAdapter } from '../base.adapter';
import {
  DeviceAdapter,
  DeviceCredentials,
  DeviceStatus,
  DeviceMetrics,
  HotspotUser,
  Voucher,
  NetworkInterface,
  Client,
  LogEntry,
} from '../device-adapter.interface';

const DEFAULT_CLOUD = 'https://cloud-as.ruijienetworks.com';
const TOKEN_TTL_MS = 25 * 60_000; // tokens live 30 min; refresh early

/**
 * Ruijie Cloud Open API.
 * Auth: POST /service/api/oauth20/client/access_token {appid, secret}
 * Every subsequent call carries ?access_token=...
 * Base varies by region (cloud-as / cloud-eu / cloud.ruijienetworks.com).
 * API access is granted per-account by Ruijie (service_rj@ruijienetworks.com).
 */
export class RuijieAdapter extends BaseAdapter implements DeviceAdapter {
  protected readonly vendorName = 'ruijie';
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;

  private get base(): string {
    const c = this.requireCredentials();
    return (c.baseUrl || DEFAULT_CLOUD).replace(/\/$/, '');
  }

  private get sn(): string {
    const c = this.requireCredentials();
    if (!c.deviceSn) {
      throw this.error('Ruijie Cloud keys devices by serial number — deviceSn is required');
    }
    return c.deviceSn;
  }

  async connect(credentials: DeviceCredentials): Promise<void> {
    this.credentials = credentials;
    await this.refreshToken();
  }

  async disconnect(): Promise<void> {
    this.credentials = null;
    this.accessToken = null;
    this.tokenExpiresAt = 0;
  }

  private async refreshToken(): Promise<void> {
    const c = this.requireCredentials();
    const appid = c.appId ?? c.clientId;
    const secret = c.appSecret ?? c.clientSecret;
    if (!appid || !secret) {
      throw this.error('Ruijie Cloud needs appId/appSecret (apply at service_rj@ruijienetworks.com)');
    }
    const res = await this.httpJson<{ code?: number; access_token?: string; msg?: string }>(
      `${this.base}/service/api/oauth20/client/access_token`,
      { method: 'POST', body: JSON.stringify({ appid, secret }) },
    );
    if (!res.access_token) {
      throw this.error(`Token request rejected (code ${res.code ?? '?'}): ${res.msg ?? 'no token returned'}`);
    }
    this.accessToken = res.access_token;
    this.tokenExpiresAt = Date.now() + TOKEN_TTL_MS;
  }

  /** Authenticated call — access_token rides as a query param, auto-refresh on code 4. */
  private async api<T = any>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
    if (Date.now() >= this.tokenExpiresAt || !this.accessToken) {
      await this.refreshToken();
    }
    const sep = path.includes('?') ? '&' : '?';
    const url = `${this.base}${path}${sep}access_token=${this.accessToken}`;
    const res = await this.httpJson<T & { code?: number; msg?: string }>(url, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.code === 4 && retry) {
      this.tokenExpiresAt = 0;
      return this.api<T>(method, path, body, false);
    }
    if (res.code !== undefined && res.code !== 0 && res.code !== 200) {
      throw this.error(`API error (code ${res.code}): ${res.msg ?? 'unknown'}`);
    }
    return res;
  }

  /* ---------------- Monitoring ---------------- */

  async getStatus(): Promise<DeviceStatus> {
    const d = await this.api<any>('GET', `/service/api/device/${this.sn}`);
    const dev = d.data ?? d;
    return {
      online: dev.online === true || dev.status === 'online' || dev.onlineStatus === 1,
      lastSeenAt: dev.lastOnlineTime ? new Date(dev.lastOnlineTime) : new Date(),
      uptime: dev.uptime,
      firmwareVersion: dev.softVersion ?? dev.firmwareVersion,
      model: dev.productClass ?? dev.model ?? dev.deviceType,
    };
  }

  async getMetrics(): Promise<DeviceMetrics> {
    const p = await this.api<any>('GET', '/logbizagent/logbiz/api/sys/current_performance');
    const perf = p.data ?? p;
    return {
      cpuUsage: perf.cpuUsage ?? perf.cpu,
      memoryUsage: perf.memoryUsage ?? perf.memory,
      activeClients: perf.onlineUsers ?? perf.staCount,
      rawData: perf,
    };
  }

  async getClients(): Promise<Client[]> {
    const res = await this.api<any>(
      'GET',
      `/service/api/maint/devices?type=sta&sn=${this.sn}`,
    );
    const rows: any[] = res.data ?? res.list ?? [];
    return rows.map(c => ({
      macAddress: c.mac ?? c.macAddress ?? '',
      ipAddress: c.ip ?? c.ipAddress,
      hostname: c.hostName ?? c.name,
      connectedAt: c.onlineTime ? new Date(c.onlineTime) : new Date(),
      uploadBytes: Number(c.txBytes ?? 0),
      downloadBytes: Number(c.rxBytes ?? 0),
    }));
  }

  async getInterfaces(): Promise<NetworkInterface[]> {
    const res = await this.api<any>('GET', `/service/api/gateway/intf/info/${this.sn}`);
    const rows: any[] = res.data ?? res.list ?? [];
    return rows.map(i => ({
      name: i.name ?? i.intfName,
      type: i.type ?? 'ethernet',
      macAddress: i.mac,
      ipAddress: i.ip ?? i.ipAddress,
      status: i.status === 'up' || i.linkStatus === 1 ? 'up' : 'down',
      speedMbps: i.speed ?? i.speedMbps,
    }));
  }

  /* ---------------- Users / vouchers ---------------- */

  private get groupId(): string {
    const c = this.requireCredentials();
    if (!c.siteId) throw this.error('Ruijie account creation needs a user groupId (credentials.siteId)');
    return c.siteId;
  }

  async createUser(user: HotspotUser): Promise<string> {
    const res = await this.api<any>(
      'POST',
      `/service/api/open/auth/account/create/${this.groupId}`,
      {
        userName: user.username,
        password: user.password,
        name: user.name ?? user.username,
        validTime: user.expiresAt ? Math.floor(user.expiresAt.getTime() / 1000) : undefined,
      },
    );
    return String(res.data?.accountId ?? res.data?.id ?? res.id ?? user.username);
  }

  async updateUser(id: string, user: Partial<HotspotUser>): Promise<void> {
    await this.api('PUT', `/service/api/open/auth/account/${id}`, {
      password: user.password,
      name: user.name,
      state: user.status === 'disabled' ? 0 : undefined,
    });
  }

  async deleteUser(id: string): Promise<void> {
    await this.api('DELETE', `/service/api/open/auth/account/${id}`);
  }

  async getUsers(): Promise<HotspotUser[]> {
    const res = await this.api<any>(
      'GET',
      `/service/api/intl/usergroup/list/${this.groupId}?pageSize=200`,
    );
    const rows: any[] = res.data?.list ?? res.data ?? [];
    return rows.map(u => ({
      id: String(u.accountId ?? u.id),
      username: u.userName ?? u.username,
      name: u.name,
      status: u.state === 0 || u.disabled ? 'disabled' : 'active',
      expiresAt: u.validTime ? new Date(u.validTime * 1000) : undefined,
    }));
  }

  async createVoucher(voucher: Voucher): Promise<string> {
    return this.createUser({
      id: '',
      username: voucher.username,
      password: voucher.password,
      name: voucher.code,
      status: 'active',
      expiresAt: voucher.expiresAt,
      dataLimitMb: voucher.dataLimitMb,
      timeLimitMinutes: voucher.timeLimitMinutes,
    });
  }

  async activateVoucher(code: string): Promise<void> {
    await this.updateUser(code, { status: 'active' });
  }

  async revokeVoucher(code: string): Promise<void> {
    await this.updateUser(code, { status: 'disabled' });
  }

  /* ---------------- Network management ---------------- */

  async reboot(): Promise<void> {
    await this.api('POST', `/service/api/open/v1/dev/${this.sn}/reboot`);
  }

  async backupConfig(): Promise<string> {
    const status = await this.getStatus();
    const dev = await this.api<any>('GET', `/service/api/device/${this.sn}`);
    return JSON.stringify({ status, device: dev.data ?? dev, exportedAt: new Date() }, null, 2);
  }

  async restoreConfig(_config: string): Promise<void> {
    throw this.error('Config restore is not exposed by Ruijie Cloud Open API');
  }

  async getLogs(): Promise<LogEntry[]> {
    const res = await this.api<any>(
      'GET',
      `/service/api/open/v1/dev/${this.sn}/devicemgtlogs?pageSize=100`,
    );
    const rows: any[] = res.data?.list ?? res.data ?? [];
    return rows.map(l => ({
      timestamp: l.time ? new Date(l.time) : new Date(),
      level: /error|fail/i.test(l.type ?? l.level ?? '') ? 'error' : 'info',
      message: l.content ?? l.message ?? '',
      source: l.type,
    }));
  }
}
