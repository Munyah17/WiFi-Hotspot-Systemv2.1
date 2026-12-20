import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { mockVouchers, mockPackages } from '../common/mock-data';
import { DevicesService } from '../devices/devices.service';

@Injectable()
export class VouchersService {
  constructor(private readonly devicesService: DevicesService) {}

  private vouchers = [...mockVouchers];

  async findAll(tenantId: string, filters?: any) {
    return this.vouchers;
  }

  platformStats() {
    const byStatus: Record<string, number> = {};
    for (const v of this.vouchers) byStatus[v.status] = (byStatus[v.status] ?? 0) + 1;
    return { total: this.vouchers.length, active: byStatus.active ?? 0, used: byStatus.used ?? 0, revoked: byStatus.revoked ?? 0 };
  }

  tenantStats(tenantId: string) {
    const owned = this.vouchers.filter((v) => (v as { tenantId?: string }).tenantId === tenantId);
    return { vouchers: owned.length, active: owned.filter((v) => v.status === 'active').length };
  }

  async findOne(id: string, tenantId: string) {
    const voucher = this.vouchers.find(v => v.id === id);
    if (!voucher) throw new NotFoundException('Voucher not found');
    return voucher;
  }

  async create(dto: CreateVoucherDto, tenantId: string) {
    const code = dto.code || this.generateCode();
    const voucher = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      code,
      username: dto.username || code,
      password: dto.password || this.generateCode(8),
      status: 'unused',
      activatedAt: null,
      expiresAt: null,
      dataUsedMb: 0,
      timeUsedMinutes: 0,
      maxDevices: dto.maxDevices || 1,
      devicesUsed: 0,
      tenantId,
    };
    this.vouchers.push(voucher);

    // Write the voucher onto the target routers' hotspot user tables.
    // Vouchers without deviceIds stay console-only (printable scratch cards).
    if (dto.deviceIds?.length) {
      (voucher as any).provisions = await this.provisionDevices(
        voucher, dto.deviceIds, tenantId,
      );
    }
    return voucher;
  }

  /** Push a stored voucher onto routers — returns per-device results. */
  async provisionDevices(voucher: any, deviceIds: string[], tenantId: string) {
    const pkg = mockPackages.find((p) => p.id === voucher.packageId);
    const payload = {
      code: voucher.code,
      username: voucher.username,
      password: voucher.password,
      packageId: voucher.packageId,
      dataLimitMb: (pkg as { dataLimitMb?: number } | undefined)?.dataLimitMb,
      timeLimitMinutes: pkg?.durationMinutes,
      maxDevices: voucher.maxDevices,
    };
    const provisions = [] as { deviceId: string; deviceName?: string; ok: boolean; error?: string }[];
    for (const deviceId of deviceIds) {
      provisions.push(await this.devicesService.provisionVoucher(deviceId, tenantId, payload));
    }
    voucher.provisions = provisions;
    return provisions;
  }

  async bulkCreate(dto: CreateVoucherDto & { quantity: number }, tenantId: string) {
    const vouchers = [];
    for (let i = 0; i < dto.quantity; i++) {
      vouchers.push(await this.create(dto, tenantId));
    }
    return vouchers;
  }

  /** Provision an existing voucher onto additional routers. */
  async provision(id: string, tenantId: string, deviceIds: string[]) {
    const voucher = await this.findOne(id, tenantId);
    return { voucherId: id, provisions: await this.provisionDevices(voucher, deviceIds, tenantId) };
  }

  async activate(idOrCode: string, tenantId: string) {
    const voucher = this.vouchers.find(v => v.code === idOrCode || v.id === idOrCode);
    if (!voucher) throw new NotFoundException('Voucher not found');
    voucher.status = 'active';
    voucher.activatedAt = new Date().toISOString();
    const pkg = mockPackages.find(p => p.id === voucher.packageId);
    if (pkg) {
      voucher.expiresAt = new Date(Date.now() + pkg.durationMinutes * 60000).toISOString();
    }
    return voucher;
  }

  async revoke(id: string, tenantId: string) {
    const voucher = await this.findOne(id, tenantId);
    voucher.status = 'revoked';
    return { success: true };
  }

  private generateCode(length = 10): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}
