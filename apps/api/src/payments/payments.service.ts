import { Injectable, NotFoundException } from '@nestjs/common';
import { mockPayments } from '../common/mock-data';

@Injectable()
export class PaymentsService {
  private payments = [...mockPayments];

  async findAll(tenantId: string) {
    return this.payments;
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
