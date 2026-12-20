import {
  AccessGrant,
  DeviceCredentials,
  PingResult,
  TracerouteResult,
  LogEntry,
} from './device-adapter.interface';

/** Vendor call timeout — LAN and cloud calls both bounded. */
const REQUEST_TIMEOUT_MS = 10_000;

export class AdapterError extends Error {
  constructor(
    public readonly vendor: string,
    message: string,
  ) {
    super(`[${vendor}] ${message}`);
  }
}

/**
 * Shared plumbing for vendor adapters: timed fetch, basic-auth helpers,
 * JSON handling. Each concrete adapter owns one device connection —
 * adapters are created per device, never shared across devices.
 */
export abstract class BaseAdapter {
  protected abstract readonly vendorName: string;
  protected credentials: DeviceCredentials | null = null;

  protected error(message: string): AdapterError {
    return new AdapterError(this.vendorName, message);
  }

  protected requireCredentials(): DeviceCredentials {
    if (!this.credentials) throw this.error('Not connected — call connect() first');
    return this.credentials;
  }

  /** fetch with a hard timeout. */
  protected async http(
    url: string,
    init: RequestInit = {},
    timeoutMs = REQUEST_TIMEOUT_MS,
  ): Promise<Response> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      return res;
    } catch (e: any) {
      if (e?.name === 'AbortError') {
        throw this.error(`Request to ${url} timed out after ${timeoutMs}ms`);
      }
      throw this.error(`Request to ${url} failed: ${e?.message ?? e}`);
    } finally {
      clearTimeout(t);
    }
  }

  protected async httpJson<T = any>(
    url: string,
    init: RequestInit = {},
  ): Promise<T> {
    const res = await this.http(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init.headers },
    });
    const text = await res.text();
    if (!res.ok) {
      throw this.error(`HTTP ${res.status} from ${url}: ${text.slice(0, 300)}`);
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw this.error(`Non-JSON response from ${url}`);
    }
  }

  protected basicAuth(creds?: Partial<DeviceCredentials>): string {
    const c = creds ?? this.requireCredentials();
    return `Basic ${Buffer.from(`${c.username}:${c.password}`).toString('base64')}`;
  }

  protected localBase(path = ''): string {
    const c = this.requireCredentials();
    const scheme = c.useHttps ? 'https' : 'http';
    const port = c.port ? `:${c.port}` : '';
    return `${scheme}://${c.ipAddress}${port}${path}`;
  }

  /**
   * MAC-based access (voucher-free top-ups). Most platforms can't do this
   * through their management API — the default fails honestly so a missing
   * override is loud, never silently faked.
   */
  async grantAccess(macAddress: string, _grant: AccessGrant): Promise<void> {
    throw this.error(`MAC-based access is not supported on this platform (MAC ${macAddress})`);
  }

  async revokeAccess(_macAddress: string): Promise<void> {
    throw this.error('MAC-based access is not supported on this platform');
  }

  // Diagnostics default implementations — vendors override where the
  // platform exposes real tools.
  async ping(target: string, count = 4): Promise<PingResult> {
    return { host: target, sent: count, received: 0, packetLoss: 100 };
  }

  async traceroute(_target: string): Promise<TracerouteResult> {
    return { hops: [] };
  }

  async getLogs(): Promise<LogEntry[]> {
    return [];
  }
}
