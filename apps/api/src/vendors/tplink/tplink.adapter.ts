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

/**
 * TP-Link Omada Open API (Omada Controller 5.x+, cloud or self-hosted).
 * Auth: POST /openapi/authorize/token?grant_type=client_credentials
 *       body {omadacId, client_id, client_secret} -> result.accessToken
 * Calls carry  Authorization: AccessToken={token}
 * Cloud base: https://{omadacId}.omada.tplinkcloud.com
 */
export class TpLinkAdapter extends BaseAdapter implements DeviceAdapter {
  protected readonly vendorName = 'tplink';
  private token: string | null = null;
  private tokenExpiresAt = 0;

  private get omadacId(): string {
    const c = this.requireCredentials();
    if (!c.omadacId) throw this.error('Omada needs an omadacId (cloud controller ID)');
    return c.omadacId;
  }

  private get base(): string {
    const c = this.requireCredentials();
    return (c.baseUrl || `https://${this.omadacId}.omada.tplinkcloud.com`).replace(/\/$/, '');
  }

  private get siteId(): string {
    const c = this.requireCredentials();
    if (!c.siteId) throw this.error('Omada needs a siteId (from /openapi/v1/{omadacId}/sites)');
    return c.siteId;
  }

  private get deviceMac(): string {
    const c = this.requireCredentials();
    if (!c.deviceSn) throw this.error('Omada devices are keyed by MAC — deviceSn is required');
    return c.deviceSn;
  }

  async connect(credentials: DeviceCredentials): Promise<void> {
    this.credentials = credentials;
    await this.refreshToken();
    // Confirm the site and device exist while we have a token.
    await this.deviceEntry();
  }

  async disconnect(): Promise<void> {
    this.credentials = null;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  private async refreshToken(): Promise<void> {
    const c = this.requireCredentials();
    if (!c.clientId || !c.clientSecret) {
      throw this.error('Omada needs clientId/clientSecret (Controller -> Settings -> Platform Integration)');
    }
    const res = await this.httpJson<{ errorCode: number; msg?: string; result?: { accessToken: string; expiresIn: number } }>(
      `${this.base}/openapi/authorize/token?grant_type=client_credentials`,
      {
        method: 'POST',
        body: JSON.stringify({
          omadacId: c.omadacId,
          client_id: c.clientId,
          client_secret: c.clientSecret,
        }),
      },
    );
    if (res.errorCode !== 0 || !res.result?.accessToken) {
      throw this.error(`Token request rejected: ${res.msg ?? `errorCode ${res.errorCode}`}`);
    }
    this.token = res.result.accessToken;
    this.tokenExpiresAt = Date.now() + (res.result.expiresIn - 300) * 1000;
  }

  private async api<T = any>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
    if (Date.now() >= this.tokenExpiresAt || !this.token) {
      await this.refreshToken();
    }
    const res = await this.httpJson<T & { errorCode: number; msg?: string }>(
      `${this.base}${path}`,
      {
        method,
        headers: { Authorization: `AccessToken=${this.token}` },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
    );
    // Token expired mid-flight -> refresh once and retry.
    if (res.errorCode === -44106 && retry) {
      this.tokenExpiresAt = 0;
      return this.api<T>(method, path, body, false);
    }
    if (res.errorCode !== 0) {
      throw this.error(`API error ${res.errorCode}: ${res.msg ?? 'unknown'}`);
    }
    return res;
  }

  private sitePath(suffix: string): string {
    return `/openapi/v1/${this.omadacId}/sites/${this.siteId}${suffix}`;
  }

  private async deviceEntry(): Promise<any> {
    const res = await this.api<any>('GET', `/openapi/v2/${this.omadacId}/sites/${this.siteId}/devices`);
    const list: any[] = res.result?.data ?? res.result ?? [];
    const mac = this.deviceMac.toLowerCase();
    return list.find((d: any) => (d.mac ?? '').toLowerCase() === mac);
  }

  /* ---------------- Monitoring ---------------- */

  async getStatus(): Promise<DeviceStatus> {
    const dev = await this.deviceEntry();
    return {
      online: !!dev && (dev.status === 14 || dev.status === 'connected' || dev.status === 1 || dev.connected === true),
      lastSeenAt: new Date(),
      uptime: dev?.uptime ? Number(dev.uptime) : undefined,
      firmwareVersion: dev?.firmwareVersion ?? dev?.firmware,
      model: dev?.model ?? dev?.type,
    };
  }

  async getMetrics(): Promise<DeviceMetrics> {
    const res = await this.api<any>(
      'GET',
      this.sitePath(`/devices/${this.deviceMac}/detail`),
    );
    const d = res.result ?? res;
    return {
      cpuUsage: d.cpuUtil,
      memoryUsage: d.memUtil,
      uptimeSeconds: d.uptime ? Number(d.uptime) : undefined,
      uploadBps: d.txRate,
      downloadBps: d.rxRate,
      activeClients: d.clientNum ?? d.userNum,
      rawData: d,
    };
  }

  async getClients(): Promise<Client[]> {
    const res = await this.api<any>(
      'GET',
      this.sitePath('/clients?page=1&pageSize=200&filters.active=true'),
    );
    const rows: any[] = res.result?.data ?? res.result ?? [];
    return rows.map(c => ({
      macAddress: c.mac ?? '',
      ipAddress: c.ip,
      hostname: c.name ?? c.hostName,
      connectedAt: c.lastSeen ? new Date(c.lastSeen) : new Date(),
      uploadBytes: Number(c.uplinkBytes ?? c.txBytes ?? 0),
      downloadBytes: Number(c.downlinkBytes ?? c.rxBytes ?? 0),
    }));
  }

  async getInterfaces(): Promise<NetworkInterface[]> {
    const res = await this.api<any>(
      'GET',
      this.sitePath(`/devices/${this.deviceMac}/detail`),
    );
    const d = res.result ?? res;
    const ports: any[] = d.portList ?? d.ports ?? [];
    return ports.map((p: any) => ({
      name: p.name ?? `port${p.port}`,
      type: 'ethernet',
      status: p.status === 1 || p.linkStatus === 'up' ? 'up' : 'down',
      speedMbps: p.speed ?? p.linkSpeed,
    }));
  }

  /* ---------------- Users / vouchers ---------------- */

  async createUser(user: HotspotUser): Promise<string> {
    const res = await this.api<any>(
      'POST',
      this.sitePath('/hotspot/clients'),
      {
        username: user.username,
        password: user.password,
        name: user.name ?? user.username,
      },
    );
    return String(res.result?.id ?? user.username);
  }

  async updateUser(id: string, user: Partial<HotspotUser>): Promise<void> {
    await this.api('PATCH', this.sitePath(`/hotspot/clients/${id}`), {
      password: user.password,
      name: user.name,
      enable: user.status ? user.status !== 'disabled' : undefined,
    });
  }

  async deleteUser(id: string): Promise<void> {
    await this.api('DELETE', this.sitePath(`/hotspot/clients/${id}`));
  }

  async getUsers(): Promise<HotspotUser[]> {
    const res = await this.api<any>(
      'GET',
      this.sitePath('/hotspot/vouchers?page=1&pageSize=200'),
    );
    const rows: any[] = res.result?.data ?? res.result ?? [];
    return rows.map((v: any) => ({
      id: String(v.id ?? v.code),
      username: v.code ?? v.voucherCode,
      status: v.status === 0 || v.used ? 'expired' : 'active',
      expiresAt: v.expireTime ? new Date(v.expireTime) : undefined,
      dataLimitMb: v.dataLimit ? Math.round(v.dataLimit / 1048576) : undefined,
      timeLimitMinutes: v.durationLimit ?? v.duration,
    }));
  }

  /** Omada's native voucher batch (single-use type 1). */
  async createVoucher(voucher: Voucher): Promise<string> {
    const res = await this.api<any>(
      'POST',
      this.sitePath('/hotspot/vouchers'),
      {
        name: voucher.code,
        codeLength: 10,
        amount: 1,
        type: 1,
        durationLimit: voucher.timeLimitMinutes,
        upLimitEnable: false,
        downLimitEnable: false,
        byteLimitEnable: !!voucher.dataLimitMb,
        byteLimit: voucher.dataLimitMb ? voucher.dataLimitMb * 1024 : undefined,
      },
    );
    return String(res.result?.id ?? voucher.code);
  }

  async activateVoucher(code: string): Promise<void> {
    await this.api('PATCH', this.sitePath(`/hotspot/vouchers/${code}/status`), { enable: true });
  }

  async revokeVoucher(code: string): Promise<void> {
    await this.api('DELETE', this.sitePath(`/hotspot/vouchers/${code}`));
  }

  /* ---------------- Network management ---------------- */

  async reboot(): Promise<void> {
    await this.api('POST', this.sitePath(`/cmd/devices/${this.deviceMac}/reboot`));
  }

  async backupConfig(): Promise<string> {
    const dev = await this.deviceEntry();
    const detail = await this.api<any>(
      'GET',
      this.sitePath(`/devices/${this.deviceMac}/detail`),
    );
    return JSON.stringify({ device: dev, detail: detail.result ?? detail, exportedAt: new Date() }, null, 2);
  }

  async restoreConfig(_config: string): Promise<void> {
    throw this.error('Config restore is not exposed by the Omada Open API');
  }

  async getLogs(): Promise<LogEntry[]> {
    const res = await this.api<any>(
      'GET',
      this.sitePath('/alerts?page=1&pageSize=100'),
    );
    const rows: any[] = res.result?.data ?? res.result ?? [];
    return rows.map((l: any) => ({
      timestamp: l.time ? new Date(l.time) : new Date(),
      level: /error|alert|warn/i.test(l.level ?? '') ? 'error' : 'info',
      message: l.message ?? l.content ?? '',
      source: l.sourceMac,
    }));
  }
}
