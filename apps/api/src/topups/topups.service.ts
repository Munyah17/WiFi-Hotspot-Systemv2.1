import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DevicesService } from '../devices/devices.service';
import { PackagesService } from '../packages/packages.service';

/**
 * Customer device registry + voucher-free access entitlements.
 *
 * A customer device is identified forever by its MAC address — the only
 * identifier a router can observe passively. "Top-ups" grant internet
 * directly to a registered MAC (data cap + rate cap + window) instead of
 * issuing a voucher the user has to type in.
 *
 * Enforcement lives on the router: on grant, the entitlement is pushed to
 * every reachable router the tenant owns via `grantAccess`; routers that
 * can't be reached keep the entitlement recorded here and retry on the
 * next push.
 *
 * TODO: persist to Supabase.
 *   customer_devices(id, customer_id, tenant_id, mac_address, label, created_at)
 *   entitlements(id, customer_device_id, customer_id, tenant_id, data_limit_mb,
 *                rate_limit_kbps, duration_days, granted_at, expires_at, status)
 *   entitlement_pushes(entitlement_id, device_id, ok, error)
 */

export interface CustomerDevice {
  id: string;
  customerId: string;
  tenantId: string;
  macAddress: string;
  label?: string;
  createdAt: string;
}

export interface Entitlement {
  id: string;
  customerDeviceId: string;
  customerId: string;
  tenantId: string;
  dataLimitMb?: number;
  rateLimitKbps?: number;
  durationDays?: number;
  grantedAt: string;
  expiresAt?: string;
  status: 'active' | 'expired' | 'revoked';
  pushes: { deviceId: string; deviceName?: string; ok: boolean; error?: string }[];
}

export interface PushResult {
  deviceId: string;
  deviceName?: string;
  ok: boolean;
  error?: string;
}

@Injectable()
export class TopupsService {
  private readonly logger = new Logger(TopupsService.name);
  private devices = new Map<string, CustomerDevice>();
  private entitlements = new Map<string, Entitlement>();

  constructor(
    private readonly devicesService: DevicesService,
    private readonly packagesService: PackagesService,
  ) {}

  /** Normalise to AA:BB:CC:DD:EE:FF; throws on malformed input. */
  normalizeMac(mac: string): string {
    const hex = mac.trim().replace(/[^0-9a-fA-F]/g, '');
    if (hex.length !== 12) {
      throw new BadRequestException('MAC address must be 12 hex digits (e.g. AA:BB:CC:DD:EE:FF)');
    }
    return hex.toUpperCase().replace(/(..)(?=.)/g, '$1:');
  }

  listDevices(customerId: string): CustomerDevice[] {
    return [...this.devices.values()].filter((d) => d.customerId === customerId);
  }

  registerDevice(customerId: string, tenantId: string, macAddress: string, label?: string) {
    const mac = this.normalizeMac(macAddress);
    const dupe = [...this.devices.values()].find(
      (d) => d.customerId === customerId && d.macAddress === mac,
    );
    if (dupe) throw new ConflictException('This device is already registered to the customer');
    const device: CustomerDevice = {
      id: `cd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerId,
      tenantId,
      macAddress: mac,
      label,
      createdAt: new Date().toISOString(),
    };
    this.devices.set(device.id, device);
    return device;
  }

  getDevice(deviceId: string): CustomerDevice {
    const d = this.devices.get(deviceId);
    if (!d) throw new NotFoundException('Customer device not found');
    return d;
  }

  async unregisterDevice(deviceId: string, tenantId: string) {
    const d = this.getDevice(deviceId);
    if (d.tenantId !== tenantId) throw new NotFoundException('Customer device not found');
    // Pull any live grants off the routers before forgetting the device.
    const pushes = await this.devicesService.revokeAccessOnAll(tenantId, d.macAddress);
    this.devices.delete(deviceId);
    return { success: true, pushes };
  }

  listEntitlements(customerId: string): Entitlement[] {
    return [...this.entitlements.values()]
      .filter((e) => e.customerId === customerId)
      .map((e) => this.withComputedStatus(e))
      .sort((a, b) => b.grantedAt.localeCompare(a.grantedAt));
  }

  /**
   * Grant access directly to a registered MAC. Either `packageId` (limits
   * derived from the package) or explicit {dataLimitMb, rateLimitKbps,
   * durationDays}. The grant is pushed to every reachable tenant router.
   */
  async topup(
    deviceId: string,
    tenantId: string,
    opts: {
      packageId?: string;
      dataLimitMb?: number;
      rateLimitKbps?: number;
      durationDays?: number;
    },
  ) {
    const device = this.getDevice(deviceId);
    if (device.tenantId !== tenantId) throw new NotFoundException('Customer device not found');

    let grant = { ...opts };
    if (opts.packageId) {
      const pkg = await this.packagesService.findOne(opts.packageId, tenantId);
      grant = {
        dataLimitMb: (pkg as { dataLimitMb?: number }).dataLimitMb,
        rateLimitKbps: pkg.downloadSpeedKbps,
        durationDays: pkg.durationMinutes / 1440,
      };
    }
    if (!grant.dataLimitMb && !grant.durationDays && !grant.rateLimitKbps) {
      throw new BadRequestException('Provide a packageId or at least one of dataLimitMb / durationDays / rateLimitKbps');
    }

    const pushes = await this.devicesService.grantAccessOnAll(tenantId, device.macAddress, {
      dataLimitMb: grant.dataLimitMb,
      rateLimitKbps: grant.rateLimitKbps,
      durationDays: grant.durationDays,
    });

    const entitlement: Entitlement = {
      id: `ent-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      customerDeviceId: device.id,
      customerId: device.customerId,
      tenantId,
      dataLimitMb: grant.dataLimitMb,
      rateLimitKbps: grant.rateLimitKbps,
      durationDays: grant.durationDays,
      grantedAt: new Date().toISOString(),
      expiresAt:
        grant.durationDays !== undefined
          ? new Date(Date.now() + grant.durationDays * 86400000).toISOString()
          : undefined,
      status: 'active',
      pushes,
    };
    this.entitlements.set(entitlement.id, entitlement);
    this.logger.log(
      `Top-up ${entitlement.id}: ${device.macAddress} — ${pushes.filter(p => p.ok).length}/${pushes.length} routers applied`,
    );
    return entitlement;
  }

  async revoke(entitlementId: string, tenantId: string) {
    const e = this.entitlements.get(entitlementId);
    if (!e || e.tenantId !== tenantId) throw new NotFoundException('Entitlement not found');
    const device = this.devices.get(e.customerDeviceId);
    const pushes = device
      ? await this.devicesService.revokeAccessOnAll(tenantId, device.macAddress)
      : [];
    e.status = 'revoked';
    return { ...e, pushes };
  }

  private withComputedStatus(e: Entitlement): Entitlement {
    if (e.status === 'active' && e.expiresAt && new Date(e.expiresAt).getTime() < Date.now()) {
      return { ...e, status: 'expired' };
    }
    return e;
  }
}
