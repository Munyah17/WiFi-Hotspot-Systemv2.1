import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateDeviceDto } from './dto/create-device.dto';
import { mockDevices } from '../common/mock-data';

@Injectable()
export class DevicesService {
  private devices = [...mockDevices];

  async findAll(tenantId: string) {
    return this.devices;
  }

  async findOne(id: string, tenantId: string) {
    const device = this.devices.find(d => d.id === id);
    if (!device) throw new NotFoundException('Device not found');
    return device;
  }

  async create(dto: CreateDeviceDto, tenantId: string) {
    const device = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      ipAddress: dto.ipAddress || '0.0.0.0',
      siteId: dto.siteId || '1',
      status: 'online',
      lastSeenAt: new Date().toISOString(),
      uptimeSeconds: 0,
      firmwareVersion: '1.0',
      tenantId,
    };
    this.devices.push(device);
    return device;
  }

  async update(id: string, dto: Partial<CreateDeviceDto>, tenantId: string) {
    const index = this.devices.findIndex(d => d.id === id);
    if (index === -1) throw new NotFoundException('Device not found');
    this.devices[index] = { ...this.devices[index], ...dto };
    return this.devices[index];
  }

  async remove(id: string, tenantId: string) {
    const index = this.devices.findIndex(d => d.id === id);
    if (index === -1) throw new NotFoundException('Device not found');
    this.devices.splice(index, 1);
    return { success: true };
  }

  async getStatus(id: string, tenantId: string) {
    const device = await this.findOne(id, tenantId);
    return { status: device.status, lastSeenAt: device.lastSeenAt };
  }

  async getMetrics(id: string, tenantId: string) {
    return {
      cpuUsage: Math.random() * 100,
      memoryUsage: Math.random() * 100,
      uptimeSeconds: Math.floor(Math.random() * 86400),
      activeClients: Math.floor(Math.random() * 50),
    };
  }

  async reboot(id: string, tenantId: string) {
    await this.findOne(id, tenantId);
    return { success: true, message: 'Device reboot initiated' };
  }
}
