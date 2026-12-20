import { Injectable, NotFoundException } from '@nestjs/common';
import { mockPayments } from '../common/mock-data';

@Injectable()
export class PaymentsService {
  private payments = [...mockPayments];

  async findAll(tenantId: string) {
    return this.payments;
  }

  /** Cross-tenant revenue figures for the Super Admin platform console. */
  platformStats() {
    const cutoff = Date.now() - 30 * 86400000;
    const recent = this.payments.filter((p) => new Date(p.createdAt).getTime() > cutoff);
    return {
      total: this.payments.length,
      last30d: recent.length,
      volume30dUsd: recent
        .filter((p) => p.status === 'completed')
        .reduce((s, p) => s + p.amount, 0),
    };
  }

  tenantStats(tenantId: string) {
    const owned = this.payments.filter((p) => (p as { tenantId?: string }).tenantId === tenantId);
    return {
      payments: owned.length,
      volumeUsd: owned.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amount, 0),
    };
  }

  async findOne(id: string, tenantId: string) {
    const payment = this.payments.find(p => p.id === id);
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async create(dto: any, tenantId: string) {
    const payment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      status: 'pending',
      transactionId: `TXN${Date.now()}`,
      createdAt: new Date().toISOString(),
      tenantId,
    };
    this.payments.push(payment);
    return payment;
  }

  async confirm(id: string, tenantId: string) {
    const payment = await this.findOne(id, tenantId);
    payment.status = 'completed';
    return { success: true };
  }
}
