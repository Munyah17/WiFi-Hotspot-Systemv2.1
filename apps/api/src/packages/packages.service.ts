import { Injectable, NotFoundException } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { mockPackages } from '../common/mock-data';

@Injectable()
export class PackagesService {
  private packages = [...mockPackages];

  async findAll(tenantId: string) {
    return this.packages;
  }

  async findOne(id: string, tenantId: string) {
    const pkg = this.packages.find(p => p.id === id);
    if (!pkg) throw new NotFoundException('Package not found');
    return pkg;
  }

  async create(dto: CreatePackageDto, tenantId: string) {
    const pkg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...dto,
      description: dto.description || '',
      currency: dto.currency || 'USD',
      isActive: dto.isActive ?? true,
      tenantId,
    };
    this.packages.push(pkg);
    return pkg;
  }

  async update(id: string, dto: Partial<CreatePackageDto>, tenantId: string) {
    const index = this.packages.findIndex(p => p.id === id);
    if (index === -1) throw new NotFoundException('Package not found');
    this.packages[index] = { ...this.packages[index], ...dto };
    return this.packages[index];
  }

  async remove(id: string, tenantId: string) {
    const index = this.packages.findIndex(p => p.id === id);
    if (index === -1) throw new NotFoundException('Package not found');
    this.packages.splice(index, 1);
    return { success: true };
  }
}
