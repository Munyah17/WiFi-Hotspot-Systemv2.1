import { BaseAdapter } from '../base.adapter';
import {
  AccessGrant,
  DeviceAdapter,
  DeviceCredentials,
  DeviceStatus,
  DeviceMetrics,
  HotspotUser,
  Voucher,
  NetworkInterface,
  Client,
  PingResult,
  TracerouteResult,
  LogEntry,
} from '../device-adapter.interface';

/** Parse RouterOS uptime strings ("1w2d03:04:05", "3h2m", "45s") to seconds. */
function parseUptime(u?: string): number {
  if (!u) return 0;
  let total = 0;
  const m = u.match(/(?:(\d+)w)?(?:(\d+)d)?(?:(\d+):)?(?:(\d+):)?(?:(\d+)s?)?/);
  if (m) {
    total += parseInt(m[1] ?? '0') * 604800;
    total += parseInt(m[2] ?? '0') * 86400;
    total += parseInt(m[3] ?? '0') * 3600;
    total += parseInt(m[4] ?? '0') * 60;
    total += parseInt(m[5] ?? '0');
  }
  return total;
}

function durationToRos(seconds?: number): string | undefined {
  if (!seconds) return undefined;
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h${m}m${sec}s`;
}

/**
 * MikroTik RouterOS v7+ REST API.
 * Base: {scheme}://{ip}/rest — HTTP Basic auth on every call.
 * Docs: https://help.mikrotik.com/docs/display/ROS/REST+API
 */
export class MikroTikAdapter extends BaseAdapter implements DeviceAdapter {
  protected readonly vendorName = 'mikrotik';

  async connect(credentials: DeviceCredentials): Promise<void> {
    this.credentials = { useHttps: false, ...credentials };
    // Verify the device answers REST (system/resource is always present).
    await this.get('/system/resource');
  }

  async disconnect(): Promise<void> {
    this.credentials = null;
  }

  private async get<T = any>(path: string): Promise<T> {
    return this.httpJson<T>(this.localBase(`/rest${path}`), {
      method: 'GET',
      headers: { Authorization: this.basicAuth() },
    });
  }

  private async send<T = any>(method: string, path: string, body?: unknown): Promise<T> {
    return this.httpJson<T>(this.localBase(`/rest${path}`), {
      method,
      headers: { Authorization: this.basicAuth() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  /* ---------------- Monitoring ---------------- */

  async getStatus(): Promise<DeviceStatus> {
    const r = await this.get('/system/resource');
    return {
      online: true,
      lastSeenAt: new Date(),
      uptime: parseUptime(r.uptime),
      firmwareVersion: r.version,
      model: r['board-name'] ?? r.platform,
    };
  }

  async getMetrics(): Promise<DeviceMetrics> {
    const r = await this.get('/system/resource');
    const totalMem = Number(r['total-memory'] ?? 0);
    const freeMem = Number(r['free-memory'] ?? 0);
    let uploadBps: number | undefined;
    let downloadBps: number | undefined;
    try {
      const ifaces = await this.get<any[]>('/interface');
      const wan = ifaces.find(i => i.name === 'ether1') ?? ifaces.find(i => i.running === 'true');
      if (wan) {
        const t = await this.send<any[]>(
          'POST',
          '/interface/monitor-traffic',
          { interface: wan.name, once: '' },
        );
        const row = Array.isArray(t) ? t[0] : t;
        downloadBps = Number(row['rx-bits-per-second'] ?? 0);
        uploadBps = Number(row['tx-bits-per-second'] ?? 0);
      }
    } catch {
      // Traffic counters are best-effort
    }
    let activeClients: number | undefined;
    try {
      const active = await this.get<any[]>('/ip/hotspot/active');
      activeClients = active.length;
    } catch {
      // Hotspot may not be configured on this box
    }
    return {
      cpuUsage: Number(r['cpu-load'] ?? 0),
      memoryUsage: totalMem ? Math.round(((totalMem - freeMem) / totalMem) * 100) : undefined,
      uptimeSeconds: parseUptime(r.uptime),
      uploadBps,
      downloadBps,
      activeClients,
      rawData: r,
    };
  }

  async getClients(): Promise<Client[]> {
    const active = await this.get<any[]>('/ip/hotspot/active');
    return active.map(a => ({
      macAddress: a['mac-address'] ?? '',
      ipAddress: a.address,
      hostname: a.user ?? a['user-name'],
      connectedAt: new Date(Date.now() - parseUptime(a['session-time-left'] ? undefined : a.uptime) * 1000),
      uploadBytes: Number(a['bytes-out'] ?? 0),
      downloadBytes: Number(a['bytes-in'] ?? 0),
    }));
  }

  async getInterfaces(): Promise<NetworkInterface[]> {
    const ifaces = await this.get<any[]>('/interface');
    return ifaces.map(i => ({
      name: i.name,
      type: i.type,
      macAddress: i['mac-address'],
      status: i.disabled === 'true' ? 'disabled' : i.running === 'true' ? 'up' : 'down',
    }));
  }

  /* ---------------- User / voucher management ---------------- */

  private toRosUser(u: Partial<HotspotUser>) {
    const body: Record<string, string> = {};
    if (u.username !== undefined) body.name = u.username;
    if (u.password !== undefined) body.password = u.password;
    if (u.name !== undefined) body.comment = u.name;
    if (u.dataLimitMb !== undefined) body['limit-bytes-total'] = String(u.dataLimitMb * 1024 * 1024);
    if (u.timeLimitMinutes !== undefined) {
      body['limit-uptime'] = durationToRos(u.timeLimitMinutes * 60) ?? '';
    }
    if (u.macAddress !== undefined) body['mac-address'] = u.macAddress;
    if (u.profileName !== undefined) body.profile = u.profileName;
    if (u.status) body.disabled = u.status === 'disabled' ? 'yes' : 'no';
    return body;
  }

  private fromRosUser(u: any): HotspotUser {
    return {
      id: u['.id'],
      username: u.name,
      name: u.comment,
      status: u.disabled === 'true' ? 'disabled' : 'active',
      dataLimitMb: u['limit-bytes-total'] ? Math.round(Number(u['limit-bytes-total']) / 1048576) : undefined,
      timeLimitMinutes: u['limit-uptime'] ? Math.round(parseUptime(u['limit-uptime']) / 60) : undefined,
    };
  }

  async createUser(user: HotspotUser): Promise<string> {
    const created = await this.send<{ '.id': string }>('PUT', '/ip/hotspot/user', this.toRosUser(user));
    return created['.id'];
  }

  async updateUser(id: string, user: Partial<HotspotUser>): Promise<void> {
    await this.send('PATCH', `/ip/hotspot/user/${id}`, this.toRosUser(user));
  }

  async deleteUser(id: string): Promise<void> {
    await this.send('DELETE', `/ip/hotspot/user/${id}`);
  }

  async getUsers(): Promise<HotspotUser[]> {
    const users = await this.get<any[]>('/ip/hotspot/user');
    return users.map(u => this.fromRosUser(u));
  }

  /** RouterOS hotspot users double as vouchers — same user record. */
  async createVoucher(voucher: Voucher): Promise<string> {
    return this.createUser({
      id: '',
      username: voucher.username,
      password: voucher.password,
      name: voucher.code,
      status: 'active',
      dataLimitMb: voucher.dataLimitMb,
      timeLimitMinutes: voucher.timeLimitMinutes,
    });
  }

  async activateVoucher(code: string): Promise<void> {
    const users = await this.get<any[]>('/ip/hotspot/user');
    const u = users.find(x => x.name === code || x.comment === code);
    if (!u) throw this.error(`Voucher ${code} not found on device`);
    await this.send('PATCH', `/ip/hotspot/user/${u['.id']}`, { disabled: 'no' });
  }

  async revokeVoucher(code: string): Promise<void> {
    const users = await this.get<any[]>('/ip/hotspot/user');
    const u = users.find(x => x.name === code || x.comment === code);
    if (!u) throw this.error(`Voucher ${code} not found on device`);
    await this.send('PATCH', `/ip/hotspot/user/${u['.id']}`, { disabled: 'yes' });
  }

  /* ---------------- MAC-based access (voucher-free top-ups) ---------------- */

  /**
   * Grants a client device internet access by binding a hotspot user to its
   * MAC. Deterministic username (`mac-{hex}`) makes re-top-ups idempotent:
   * a second grant PATCHes the same record with fresh limits.
   *
   * Requires the router's hotspot profile to allow MAC login
   * (`login-by` containing `mac` or `mac-auth` on the server).
   */
  async grantAccess(macAddress: string, grant: AccessGrant): Promise<void> {
    const norm = macAddress.toLowerCase().replace(/[^0-9a-f]/g, '');
    const username = `mac-${norm}`;

    // Per-client rate caps live on the user *profile* in RouterOS, not the
    // user — maintain a shared hsc-{speed} profile and assign it.
    let profileName: string | undefined;
    if (grant.rateLimitKbps) {
      const k = Math.max(1, Math.floor(grant.rateLimitKbps));
      profileName = `hsc-${k}kbps`;
      const profiles = await this.get<any[]>('/ip/hotspot/user/profile');
      if (!profiles.find((p) => p.name === profileName)) {
        await this.send('PUT', '/ip/hotspot/user/profile', {
          name: profileName,
          'rate-limit': `${k}k/${k}k`,
        });
      }
    }

    const user: Partial<HotspotUser> = {
      username,
      password: norm.slice(-8), // placeholder — MAC login never prompts
      macAddress,
      name: `mac-topup:${macAddress}`,
      status: 'active',
      dataLimitMb: grant.dataLimitMb,
      profileName,
      timeLimitMinutes:
        grant.durationDays !== undefined ? Math.round(grant.durationDays * 1440) : undefined,
    };

    const users = await this.get<any[]>('/ip/hotspot/user');
    const existing = users.find(
      (u) => u.name === username || u['mac-address']?.toLowerCase() === macAddress.toLowerCase(),
    );
    if (existing) {
      await this.send('PATCH', `/ip/hotspot/user/${existing['.id']}`, this.toRosUser(user));
    } else {
      await this.send('PUT', '/ip/hotspot/user', this.toRosUser(user));
    }
  }

  async revokeAccess(macAddress: string): Promise<void> {
    const norm = macAddress.toLowerCase().replace(/[^0-9a-f]/g, '');
    const users = await this.get<any[]>('/ip/hotspot/user');
    const u = users.find(
      (x) => x.name === `mac-${norm}` || x['mac-address']?.toLowerCase() === macAddress.toLowerCase(),
    );
    if (u) await this.send('DELETE', `/ip/hotspot/user/${u['.id']}`);
  }

  /* ---------------- Network management ---------------- */

  async reboot(): Promise<void> {
    try {
      await this.send('POST', '/system/reboot');
    } catch {
      // Connection drops as the router reboots — that's success.
    }
  }

  async backupConfig(): Promise<string> {
    // /export returns the full RouterOS script
    const res = await this.http(this.localBase('/rest/export'), {
      method: 'POST',
      headers: {
        Authorization: this.basicAuth(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    return res.text();
  }

  async restoreConfig(config: string): Promise<void> {
    await this.send('POST', '/import', { 'file-name': config });
  }

  /* ---------------- Diagnostics ---------------- */

  async ping(target: string, count = 4): Promise<PingResult> {
    const rows = await this.send<any[]>('POST', '/ping', { address: target, count: String(count) });
    const arr = Array.isArray(rows) ? rows : [rows];
    const received = arr.filter(r => r.status === 'reply received' || r.time).length;
    const times = arr.map(r => parseFloat(String(r.time ?? '').replace('ms', ''))).filter(n => !Number.isNaN(n));
    return {
      host: target,
      sent: count,
      received,
      packetLoss: Math.round(((count - received) / count) * 100),
      avgRtt: times.length ? `${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(1)}ms` : undefined,
      minRtt: times.length ? `${Math.min(...times).toFixed(1)}ms` : undefined,
      maxRtt: times.length ? `${Math.max(...times).toFixed(1)}ms` : undefined,
    };
  }

  async traceroute(target: string): Promise<TracerouteResult> {
    try {
      const rows = await this.send<any[]>('POST', '/tool/traceroute', { address: target, count: '1' });
      const arr = Array.isArray(rows) ? rows : [rows];
      return {
        hops: arr.map((r, i) => ({
          ttl: Number(r.ttl ?? i + 1),
          host: r.address ?? r.host ?? '*',
          rtt: String(r.time ?? ''),
        })),
      };
    } catch {
      return { hops: [] };
    }
  }

  async getLogs(): Promise<LogEntry[]> {
    const logs = await this.get<any[]>('/log');
    return logs.slice(-100).map(l => ({
      timestamp: new Date(),
      level: /error|critical/.test(l.topics ?? '') ? 'error' : /warning/.test(l.topics ?? '') ? 'warning' : 'info',
      message: l.message ?? '',
      source: l.topics,
    }));
  }
}
