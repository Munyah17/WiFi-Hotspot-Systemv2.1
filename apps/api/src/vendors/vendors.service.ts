import { Injectable, BadRequestException } from '@nestjs/common';
import { DeviceAdapter, DeviceCredentials } from './device-adapter.interface';
import { MikroTikAdapter } from './mikrotik/mikrotik.adapter';
import { RuijieAdapter } from './ruijie/ruijie.adapter';
import { TpLinkAdapter } from './tplink/tplink.adapter';
import { HuaweiAdapter } from './huawei/huawei.adapter';
import { WavlinkAdapter } from './wavlink/wavlink.adapter';
import { CudyAdapter } from './cudy/cudy.adapter';
import { OpenWrtAdapter } from './openwrt/openwrt.adapter';

export type DeviceVendor =
  | 'mikrotik'
  | 'ruijie'
  | 'tplink'
  | 'huawei'
  | 'wavlink'
  | 'cudy'
  | 'openwrt';

interface DeviceSession {
  adapter: DeviceAdapter;
  connectedAt: number;
}

const factories: Record<DeviceVendor, () => DeviceAdapter> = {
  mikrotik: () => new MikroTikAdapter(),
  ruijie: () => new RuijieAdapter(),
  tplink: () => new TpLinkAdapter(),
  huawei: () => new HuaweiAdapter(),
  wavlink: () => new WavlinkAdapter(),
  cudy: () => new CudyAdapter(),
  openwrt: () => new OpenWrtAdapter(),
};

/**
 * Vendor registry + live device sessions.
 *
 * Each device gets its OWN adapter instance (adapters hold connection
 * state — credentials, tokens, sessions — so sharing across devices
 * would cross-contaminate). Sessions are cached per deviceId and only
 * reconnect when the device is first used or after a failure.
 */
@Injectable()
export class VendorsService {
  private sessions = new Map<string, DeviceSession>();

  supportedVendors(): DeviceVendor[] {
    return Object.keys(factories) as DeviceVendor[];
  }

  /** Fresh adapter for a vendor — caller owns the connection lifecycle. */
  createAdapter(vendor: string): DeviceAdapter {
    const factory = factories[vendor.toLowerCase() as DeviceVendor];
    if (!factory) {
      throw new BadRequestException(`Unsupported vendor: ${vendor}`);
    }
    return factory();
  }

  /** Reused session per device — reconnects on first use. */
  async ensureSession(
    deviceId: string,
    vendor: string,
    credentials: DeviceCredentials,
  ): Promise<DeviceAdapter> {
    const existing = this.sessions.get(deviceId);
    if (existing) return existing.adapter;
    const adapter = this.createAdapter(vendor);
    await adapter.connect(credentials);
    this.sessions.set(deviceId, { adapter, connectedAt: Date.now() });
    return adapter;
  }

  /** Run an operation against a device, dropping the session on failure. */
  async invoke<T>(
    deviceId: string,
    vendor: string,
    credentials: DeviceCredentials,
    op: (adapter: DeviceAdapter) => Promise<T>,
  ): Promise<T> {
    try {
      const adapter = await this.ensureSession(deviceId, vendor, credentials);
      return await op(adapter);
    } catch (e) {
      this.sessions.delete(deviceId);
      throw e;
    }
  }

  dropSession(deviceId: string) {
    const s = this.sessions.get(deviceId);
    if (s) {
      s.adapter.disconnect().catch(() => undefined);
      this.sessions.delete(deviceId);
    }
  }

  /* ---- Legacy helpers (kept for any existing callers) ---- */

  getAdapter(vendor: string): DeviceAdapter {
    return this.createAdapter(vendor);
  }

  async connectDevice(vendor: string, credentials: DeviceCredentials) {
    const adapter = this.createAdapter(vendor);
    await adapter.connect(credentials);
    return { success: true };
  }

  async disconnectDevice(vendor: string) {
    void vendor;
    return { success: true };
  }
}
