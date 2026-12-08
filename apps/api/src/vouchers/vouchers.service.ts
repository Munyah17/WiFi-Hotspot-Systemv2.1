import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { mockVouchers, mockPackages } from '../common/mock-data';

@Injectable()
export class VouchersService {
  private vouchers = [...mockVouchers];

  async findAll(tenantId: string, filters?: any) {
    return this.vouchers;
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
    return voucher;
  }

  async bulkCreate(dto: CreateVoucherDto & { quantity: number }, tenantId: string) {
    const vouchers = [];
    for (let i = 0; i < dto.quantity; i++) {
      vouchers.push(await this.create(dto, tenantId));
    }
    return vouchers;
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
