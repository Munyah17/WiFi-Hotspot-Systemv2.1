import { Controller, Get, Post, Patch, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('devices')
@UseGuards(JwtAuthGuard)
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.devicesService.findAll(user.tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.findOne(id, user.tenantId);
  }

  @Post()
  create(@Body() dto: CreateDeviceDto, @CurrentUser() user: any) {
    return this.devicesService.create(dto, user.tenantId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any, @CurrentUser() user: any) {
    return this.devicesService.update(id, dto, user.tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.remove(id, user.tenantId);
  }

  @Get(':id/status')
  getStatus(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.getStatus(id, user.tenantId);
  }

  @Get(':id/metrics')
  getMetrics(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.getMetrics(id, user.tenantId);
  }

  @Get(':id/clients')
  getClients(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.getClients(id, user.tenantId);
  }

  @Post(':id/reboot')
  reboot(@Param('id') id: string, @CurrentUser() user: any) {
    return this.devicesService.reboot(id, user.tenantId);
  }
}
