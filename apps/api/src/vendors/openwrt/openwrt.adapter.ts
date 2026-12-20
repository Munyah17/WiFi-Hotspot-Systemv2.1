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

const NULL_SESSION = '00000000000000000000000000000000';

/**
 * OpenWrt-family adapter — ubus JSON-RPC over HTTP at /ubus.
 * Works for stock OpenWrt plus OpenWrt-derived firmwares (Wavlink, Cudy).
 * Hotspot-user/voucher CRUD depends on what the firmware exposes —
 * ubus/session objects vary per build, so those stay unimplemented here.
 */
export class OpenWrtAdapter extends BaseAdapter implements DeviceAdapter {
  protected readonly vendorName: string = 'openwrt';
  private session = NULL_SESSION;

  async connect(credentials: DeviceCredentials): Promise<void> {
    this.credentials = { useHttps: false, ...credentials };
    const c = this.credentials;
    const res = await this.ubus('session', 'login', {
      username: c.username,
      password: c.password,
    });
    const sid = res?.ubus_rpc_session;
    if (!sid) throw this.error('ubus login rejected — check credentials and that rpcd/uhttpd is reachable');
    this.session = sid;
  }

  async disconnect(): Promise<void> {
    this.session = NULL_SESSION;
    this.credentials = null;
  }

  private rpcId = 0;

  private async ubus<T = any>(object: string, method: string, params: Record<string, unknown> = {}): Promise<T> {
    const res = await this.httpJson<{ result?: [number, T]; error?: { message: string } }>(
      this.localBase('/ubus'),
      {
        method: 'POST',
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: ++this.rpcId,
          method: 'call',
          params: [this.session, object, method, params],
        }),
      },
    );
    if (res.error) throw this.error(`ubus error: ${res.error.message}`);
    const [code, data] = res.result ?? [6, undefined];
    if (code !== 0) throw this.error(`ubus ${object}.${method} failed (code ${code})`);
    return data as T;
  }

  /* ---------------- Monitoring ---------------- */

  async getStatus(): Promise<DeviceStatus> {
    const [board, info] = await Promise.all([
      this.ubus<any>('system', 'board').catch(() => ({})),
      this.ubus<any>('system', 'info').catch(() => ({})),
    ]);
    return {
      online: true,
      lastSeenAt: new Date(),
      uptime: info.uptime,
      firmwareVersion: board.release?.version,
      model: board.model ?? board.board_name,
    };
  }

  async getMetrics(): Promise<DeviceMetrics> {
    const info = await this.ubus<any>('system', 'info');
    const mem = info.memory ?? {};
    return {
      cpuUsage: Array.isArray(info.load) ? Math.round((info.load[0] / 65536) * 100) : undefined,
      memoryUsage: mem.total ? Math.round(((mem.total - (mem.free ?? 0)) / mem.total) * 100) : undefined,
      uptimeSeconds: info.uptime,
      rawData: info,
    };
  }

  async getClients(): Promise<Client[]> {
    try {
      const iw = await this.ubus<any>('hostapd.wlan0', 'get_clients');
      return Object.entries(iw.clients ?? {}).map(([mac, c]: [string, any]) => ({
        macAddress: mac,
        hostname: c?.hostname,
        connectedAt: new Date(Date.now() - (c?.connected_time ?? 0) * 1000),
        uploadBytes: Number(c?.bytes?.tx ?? 0),
        downloadBytes: Number(c?.bytes?.rx ?? 0),
      }));
    } catch {
      return [];
    }
  }

  async getInterfaces(): Promise<NetworkInterface[]> {
    const dump = await this.ubus<any>('network.interface', 'dump');
    return (dump.interface ?? []).map((i: any) => ({
      name: i.interface ?? i.proto ?? 'unknown',
      type: i['l3_device'] ? 'ethernet' : 'virtual',
      macAddress: i.mac,
      ipAddress: i['ipv4-address']?.[0]?.address,
      status: i.up ? 'up' : 'down',
    }));
  }

  /* ---------------- Users / vouchers (firmware-dependent) ---------------- */

  async createUser(_u: HotspotUser): Promise<string> {
    throw this.error('Hotspot users depend on the firmware build — not exposed via ubus');
  }

  async updateUser(): Promise<void> {
    throw this.error('Not supported via ubus');
  }

  async deleteUser(): Promise<void> {
    throw this.error('Not supported via ubus');
  }

  async getUsers(): Promise<HotspotUser[]> {
    return [];
  }

  async createVoucher(_v: Voucher): Promise<string> {
    throw this.error('Voucher provisioning is not exposed via ubus');
  }

  async activateVoucher(): Promise<void> {}
  async revokeVoucher(): Promise<void> {}

  /* ---------------- Network management ---------------- */

  async reboot(): Promise<void> {
    try {
      await this.ubus('system', 'reboot');
    } catch {
      // connection drops while rebooting — success
    }
  }

  async backupConfig(): Promise<string> {
    const [board, dump] = await Promise.all([
      this.ubus<any>('system', 'board').catch(() => ({})),
      this.ubus<any>('network.interface', 'dump').catch(() => ({})),
    ]);
    return JSON.stringify({ board, network: dump, exportedAt: new Date() }, null, 2);
  }

  async restoreConfig(): Promise<void> {
    throw this.error('Config restore is not exposed via ubus');
  }

  async getLogs(): Promise<LogEntry[]> {
    try {
      const res = await this.ubus<any>('log', 'read', { lines: 100 });
      return (res.log ?? []).map((line: string) => ({
        timestamp: new Date(),
        level: /error|fail/i.test(line) ? 'error' : /warn/i.test(line) ? 'warning' : 'info',
        message: line,
      }));
    } catch {
      return [];
    }
  }
}
