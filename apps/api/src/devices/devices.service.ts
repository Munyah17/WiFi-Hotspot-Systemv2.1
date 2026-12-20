import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateDeviceDto } from './dto/create-device.dto';
import { mockDevices } from '../common/mock-data';
import { TrialsService } from '../trials/trials.service';
import { VendorsService } from '../vendors/vendors.service';
import { AccessGrant, DeviceAdapter, DeviceCredentials, Voucher } from '../vendors/device-adapter.interface';

type StoredDevice = Record<string, any>;

/** Vendors reached directly on the LAN vs. through a cloud controller. */
const LOCAL_VENDORS = new Set(['mikrotik', 'huawei', 'wavlink', 'cudy', 'openwrt']);
const CLOUD_VENDORS = new Set(['ruijie', 'tplink']);

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);

  constructor(
    private readonly trialsService: TrialsService,
    private readonly vendorsService: VendorsService,
  ) {}

  private devices: StoredDevice[] = [...mockDevices];

  async findAll(_tenantId: string) {
    return this.devices;
  }

  /** Cross-tenant counts for the Super Admin platform console. */
  platformStats() {
    const byStatus: Record<string, number> = {};
    for (const d of this.devices) byStatus[d.status] = (byStatus[d.status] ?? 0) + 1;
    return { total: this.devices.length, online: byStatus.online ?? 0, offline: byStatus.offline ?? 0, degraded: byStatus.degraded ?? 0 };
  }

  tenantStats(tenantId: string) {
    const owned = this.devices.filter((d) => d.tenantId === tenantId);
    const online = owned.filter((d) => d.status === 'online').length;
    return { devices: owned.length, online };
  }

  async findOne(id: string, _tenantId: string) {
    const device = this.devices.find(d => d.id === id);
    if (!device) throw new NotFoundException('Device not found');
    return device;
  }

  async create(dto: CreateDeviceDto, tenantId: string) {
    // Anti trial-hopping: a trialed router's fingerprint is burned forever
    // and can never be enrolled on another trial (paid plans unaffected).
    this.trialsService.claimDeviceForTrial(
      tenantId,
      this.trialsService.fingerprint({
        macAddress: dto.macAddress,
        serialNumber: dto.serialNumber,
      }),
    );
    const device: StoredDevice = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      ipAddress: dto.ipAddress || '0.0.0.0',
      siteId: dto.siteId || '1',
      status: 'pending',
      lastSeenAt: null,
      uptimeSeconds: 0,
      firmwareVersion: '1.0',
      tenantId,
    };
    this.devices.push(device);

    // Try a real handshake right away — reachable devices come up online.
    if (this.hasConnection(device)) {
      try {
        await this.invoke(device, a => a.getStatus());
        device.status = 'online';
        device.lastSeenAt = new Date().toISOString();
      } catch (e) {
        this.logger.warn(`Device ${device.id} connect failed: ${(e as Error).message}`);
        device.status = 'offline';
      }
    }
    return device;
  }

  async update(id: string, dto: Partial<CreateDeviceDto>, tenantId: string) {
    const index = this.devices.findIndex(d => d.id === id);
    if (index === -1) throw new NotFoundException('Device not found');
    this.devices[index] = { ...this.devices[index], ...dto };
    // Credentials may have changed — force a fresh adapter session.
    this.vendorsService.dropSession(id);
    return this.devices[index];
  }

  async remove(id: string, tenantId: string) {
    const index = this.devices.findIndex(d => d.id === id);
    if (index === -1) throw new NotFoundException('Device not found');
    this.devices.splice(index, 1);
    this.vendorsService.dropSession(id);
    return { success: true };
  }

  async getStatus(id: string, tenantId: string) {
    const device = await this.findOne(id, tenantId);
    if (!this.hasConnection(device)) {
      return { status: device.status, lastSeenAt: device.lastSeenAt };
    }
    try {
      const s = await this.invoke(device, a => a.getStatus());
      device.status = s.online ? 'online' : 'offline';
      device.lastSeenAt = s.lastSeenAt.toISOString();
      device.uptimeSeconds = s.uptime ?? device.uptimeSeconds;
      device.firmwareVersion = s.firmwareVersion ?? device.firmwareVersion;
      if (s.model) device.model = s.model;
      return { status: device.status, lastSeenAt: device.lastSeenAt, model: s.model, firmwareVersion: s.firmwareVersion };
    } catch (e) {
      device.status = 'offline';
      return { status: 'offline', lastSeenAt: device.lastSeenAt, error: (e as Error).message };
    }
  }

  async getMetrics(id: string, tenantId: string) {
    const device = await this.findOne(id, tenantId);
    if (!this.hasConnection(device)) {
      return {
        cpuUsage: Math.random() * 100,
        memoryUsage: Math.random() * 100,
        uptimeSeconds: device.uptimeSeconds ?? Math.floor(Math.random() * 86400),
        activeClients: Math.floor(Math.random() * 50),
      };
    }
    try {
      return await this.invoke(device, a => a.getMetrics());
    } catch (e) {
      device.status = 'offline';
      return { error: (e as Error).message, status: 'offline' };
    }
  }

  async getClients(id: string, tenantId: string) {
    const device = await this.findOne(id, tenantId);
    if (!this.hasConnection(device)) return [];
    try {
      return await this.invoke(device, a => a.getClients());
    } catch {
      return [];
    }
  }

  async reboot(id: string, tenantId: string) {
    const device = await this.findOne(id, tenantId);
    if (this.hasConnection(device)) {
      try {
        await this.invoke(device, a => a.reboot());
        device.status = 'offline';
        return { success: true, message: 'Reboot command sent to device' };
      } catch (e) {
        return { success: false, message: `Reboot failed: ${(e as Error).message}` };
      }
    }
    return { success: true, message: 'Device reboot initiated' };
  }

  /* ---------------- provisioning (MAC top-ups & vouchers) ---------------- */

  /**
   * Run an access operation on every tenant device that has enough
   * connection info to reach — per-device success is reported, never
   * thrown, so one dead router can't sink the batch.
   */
  private async pushToAll(
    tenantId: string,
    op: (adapter: DeviceAdapter) => Promise<unknown>,
  ): Promise<{ deviceId: string; deviceName?: string; ok: boolean; error?: string }[]> {
    const targets = this.devices.filter(
      (d) => d.tenantId === tenantId && this.hasConnection(d),
    );
    const settled = await Promise.allSettled(targets.map((d) => this.invoke(d, op)));
    return targets.map((d, i) => {
      const r = settled[i];
      return {
        deviceId: d.id,
        deviceName: d.name,
        ok: r.status === 'fulfilled',
        error: r.status === 'rejected' ? String(r.reason?.message ?? r.reason) : undefined,
      };
    });
  }

  grantAccessOnAll(tenantId: string, macAddress: string, grant: AccessGrant) {
    return this.pushToAll(tenantId, (a) => a.grantAccess(macAddress, grant));
  }

  revokeAccessOnAll(tenantId: string, macAddress: string) {
    return this.pushToAll(tenantId, (a) => a.revokeAccess(macAddress));
  }

  /** Write a voucher onto a specific router's hotspot user table. */
  async provisionVoucher(deviceId: string, tenantId: string, voucher: Voucher) {
    const device = await this.findOne(deviceId, tenantId);
    if (!this.hasConnection(device)) {
      return { deviceId, deviceName: device.name, ok: false, error: 'Device has no connection credentials' };
    }
    try {
      await this.invoke(device, (a) => a.createVoucher(voucher));
      return { deviceId, deviceName: device.name, ok: true };
    } catch (e) {
      return { deviceId, deviceName: device.name, ok: false, error: (e as Error).message };
    }
  }

  /* ---------------- helpers ---------------- */

  /** True when the stored device has everything its vendor needs to connect. */
  private hasConnection(d: StoredDevice): boolean {
    const v = (d.vendor ?? '').toLowerCase();
    if (LOCAL_VENDORS.has(v)) {
      // Password may legitimately be empty (factory-default MikroTik).
      return !!(d.ipAddress && d.username);
    }
    if (v === 'ruijie') {
      return !!((d.appId || d.clientId) && (d.appSecret || d.clientSecret) && (d.serialNumber || d.macAddress));
    }
    if (v === 'tplink') {
      return !!(d.omadacId && d.clientId && d.clientSecret && d.siteId && (d.macAddress || d.serialNumber));
    }
    return false;
  }

  private credentialsFor(d: StoredDevice): DeviceCredentials {
    return {
      username: d.username ?? '',
      password: d.password ?? '',
      ipAddress: d.ipAddress,
      port: d.port,
      useHttps: d.useHttps,
      apiKey: d.apiKey,
      clientId: d.clientId ?? d.appId,
      clientSecret: d.clientSecret ?? d.appSecret,
      appId: d.appId,
      appSecret: d.appSecret,
      baseUrl: d.baseUrl,
      omadacId: d.omadacId,
      siteId: d.cloudSiteId ?? d.siteId,
      deviceSn: d.serialNumber ?? d.macAddress,
    };
  }

  private invoke<T>(
    device: StoredDevice,
    op: (adapter: DeviceAdapter) => Promise<T>,
  ): Promise<T> {
    return this.vendorsService.invoke(device.id, device.vendor, this.credentialsFor(device), op);
  }
}
