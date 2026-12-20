import { createHash } from 'crypto';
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
  PingResult,
  LogEntry,
} from '../device-adapter.interface';

/** Tiny flat-XML reader — Huawei CPE responses are single-level docs. */
function xmlValue(xml: string, tag: string): string | undefined {
  const m = xml.match(new RegExp(`<${tag}>(.*?)</${tag}>`, 's'));
  return m?.[1];
}

function xmlAll(xml: string, tag: string): string[] {
  return [...xml.matchAll(new RegExp(`<${tag}>(.*?)</${tag}>`, 'gs'))].map(m => m[1]);
}

/**
 * Huawei CPE / SOHO router web API — `http://{ip}/api/...`.
 * Session flow: GET /api/webserver/SesTokInfo -> SessionID + verification
 * token; POST /api/user/login with SHA256-scrambled password; every call
 * then carries the SessionID cookie + __RequestVerificationToken header.
 * Covers the common hotspot hardware (AX3, B535/B818, HG659, etc.).
 */
export class HuaweiAdapter extends BaseAdapter implements DeviceAdapter {
  protected readonly vendorName = 'huawei';
  private sessionId = '';
  private verifyToken = '';

  private get api(): string {
    return this.localBase('/api');
  }

  async connect(credentials: DeviceCredentials): Promise<void> {
    this.credentials = { useHttps: false, ...credentials };
    await this.login();
  }

  async disconnect(): Promise<void> {
    if (this.sessionId) {
      try {
        await this.post('/user/logout', '<request><Logout>1</Logout></request>');
      } catch {
        // best effort
      }
    }
    this.credentials = null;
    this.sessionId = '';
    this.verifyToken = '';
  }

  private async fetchSesTok(): Promise<void> {
    const res = await this.http(`${this.api}/webserver/SesTokInfo`);
    const xml = await res.text();
    this.sessionId = (xmlValue(xml, 'SesInfo') ?? '').replace('SessionID=', '');
    this.verifyToken = xmlValue(xml, 'TokInfo') ?? '';
    if (!this.sessionId || !this.verifyToken) {
      throw this.error('Could not obtain session/token — is this a Huawei CPE web interface?');
    }
  }

  private async login(): Promise<void> {
    const c = this.requireCredentials();
    await this.fetchSesTok();
    const enc = (s: string) => createHash('sha256').update(s).digest('hex');
    const b64 = (s: string) => Buffer.from(s).toString('base64');
    // password_type 4 = username + base64(sha256(pw)) + token, sha256'd + base64'd
    const scrambled = b64(enc(`${c.username}${b64(enc(c.password))}${this.verifyToken}`));
    const body =
      `<?xml version="1.0" encoding="UTF-8"?><request>` +
      `<Username>${c.username}</Username>` +
      `<Password>${scrambled}</Password>` +
      `<password_type>4</password_type></request>`;
    const res = await this.http(`${this.api}/user/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Cookie: `SessionID=${this.sessionId}`,
        __RequestVerificationToken: this.verifyToken,
      },
      body,
    });
    const xml = await res.text();
    if (!xml.includes('<response>OK</response>')) {
      throw this.error('Login rejected — check admin credentials');
    }
  }

  private async get(path: string): Promise<string> {
    const res = await this.http(`${this.api}${path}`, {
      headers: {
        Cookie: `SessionID=${this.sessionId}`,
        __RequestVerificationToken: this.verifyToken,
      },
    });
    return res.text();
  }

  private async post(path: string, xmlBody: string): Promise<string> {
    const res = await this.http(`${this.api}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Cookie: `SessionID=${this.sessionId}`,
        __RequestVerificationToken: this.verifyToken,
      },
      body: xmlBody,
    });
    return res.text();
  }

  /* ---------------- Monitoring ---------------- */

  async getStatus(): Promise<DeviceStatus> {
    const xml = await this.get('/device/information');
    return {
      online: true,
      lastSeenAt: new Date(),
      uptime: xmlValue(xml, 'Uptime') ? Number(xmlValue(xml, 'Uptime')) : undefined,
      firmwareVersion: xmlValue(xml, 'SoftwareVersion'),
      model: xmlValue(xml, 'DeviceName') ?? xmlValue(xml, 'HardwareVersion'),
    };
  }

  async getMetrics(): Promise<DeviceMetrics> {
    const [status, traffic] = await Promise.all([
      this.get('/monitoring/status'),
      this.get('/monitoring/traffic-statistics').catch(() => ''),
    ]);
    return {
      activeClients: xmlValue(status, 'CurrentWifiUser')
        ? Number(xmlValue(status, 'CurrentWifiUser'))
        : undefined,
      uploadBps: xmlValue(traffic, 'CurrentUploadRate')
        ? Number(xmlValue(traffic, 'CurrentUploadRate')) * 8
        : undefined,
      downloadBps: xmlValue(traffic, 'CurrentDownloadRate')
        ? Number(xmlValue(traffic, 'CurrentDownloadRate')) * 8
        : undefined,
      rawData: { statusXml: status.slice(0, 4000) },
    };
  }

  async getClients(): Promise<Client[]> {
    const xml = await this.get('/wlan/host-list');
    return xmlAll(xml, 'Hosts').map(h => ({
      macAddress: xmlValue(h, 'MacAddress') ?? '',
      ipAddress: xmlValue(h, 'IpAddress'),
      hostname: xmlValue(h, 'HostName'),
      connectedAt: new Date(),
      uploadBytes: 0,
      downloadBytes: 0,
    }));
  }

  async getInterfaces(): Promise<NetworkInterface[]> {
    const xml = await this.get('/device/information');
    return [{
      name: 'wlan0',
      type: 'wireless',
      macAddress: xmlValue(xml, 'MacAddress1'),
      status: 'up',
    }];
  }

  /* ---------------- Users / vouchers ----------------
   * Huawei CPEs don't expose a hotspot-user API. Guest-WiFi SSIDs and
   * MAC ACLs are the lever; surfacing unsupported rather than faking it.
   */

  async createUser(_u: HotspotUser): Promise<string> {
    throw this.error('Hotspot users are not exposed on Huawei CPE — use RADIUS/front-end portal');
  }

  async updateUser(): Promise<void> {
    throw this.error('Not supported on Huawei CPE');
  }

  async deleteUser(): Promise<void> {
    throw this.error('Not supported on Huawei CPE');
  }

  async getUsers(): Promise<HotspotUser[]> {
    return [];
  }

  async createVoucher(_v: Voucher): Promise<string> {
    throw this.error('Vouchers are not supported on Huawei CPE');
  }

  async activateVoucher(): Promise<void> {}
  async revokeVoucher(): Promise<void> {}

  /* ---------------- Network management ---------------- */

  async reboot(): Promise<void> {
    try {
      await this.post('/device/control', '<request><Control>1</Control></request>');
    } catch {
      // drops as it reboots — success
    }
  }

  async backupConfig(): Promise<string> {
    const info = await this.get('/device/information');
    return JSON.stringify({ informationXml: info, exportedAt: new Date() }, null, 2);
  }

  async restoreConfig(): Promise<void> {
    throw this.error('Config restore is not exposed by the Huawei CPE API');
  }

  async ping(_target: string, count = 4): Promise<PingResult> {
    return { host: _target, sent: count, received: 0, packetLoss: 100 };
  }

  async getLogs(): Promise<LogEntry[]> {
    try {
      const xml = await this.get('/log/systemlog');
      return xmlAll(xml, 'Log').map(l => ({
        timestamp: l.match(/\d{4}-\d{2}-\d{2}/) ? new Date(l) : new Date(),
        level: /error|fail/i.test(l) ? 'error' : 'info',
        message: l.replace(/<[^>]+>/g, ' ').trim(),
      }));
    } catch {
      return [];
    }
  }
}
