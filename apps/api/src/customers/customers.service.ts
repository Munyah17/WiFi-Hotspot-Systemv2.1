import { Injectable, NotFoundException } from '@nestjs/common';
import { mockCustomers } from '../common/mock-data';

@Injectable()
export class CustomersService {
  private customers = [...mockCustomers];

  async findAll(tenantId: string) {
    return this.customers;
  }

  platformStats() {
    return { total: this.customers.length };
  }

  tenantStats(tenantId: string) {
    return { customers: this.customers.filter((c) => (c as { tenantId?: string }).tenantId === tenantId).length };
  }

  async findOne(id: string, tenantId: string) {
    const customer = this.customers.find(c => c.id === id);
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async create(dto: any, tenantId: string) {
    const customer = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      status: 'active',
      totalSpent: 0,
      lastPurchaseAt: null,
      tenantId,
    };
    this.customers.push(customer);
    return customer;
  }

  async update(id: string, dto: any, tenantId: string) {
    const index = this.customers.findIndex(c => c.id === id);
    if (index === -1) throw new NotFoundException('Customer not found');
    this.customers[index] = { ...this.customers[index], ...dto };
    return this.customers[index];
  }

  async remove(id: string, tenantId: string) {
    const index = this.customers.findIndex(c => c.id === id);
    if (index === -1) throw new NotFoundException('Customer not found');
    this.customers.splice(index, 1);
    return { success: true };
  }
}
