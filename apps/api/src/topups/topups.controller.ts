import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { TopupsService } from './topups.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller()
@UseGuards(JwtAuthGuard)
export class TopupsController {
  constructor(private readonly topupsService: TopupsService) {}

  /* ---- Customer devices (MAC registry) ---- */

  @Get('customers/:customerId/devices')
  listDevices(@Param('customerId') customerId: string) {
    return this.topupsService.listDevices(customerId);
  }

  @Post('customers/:customerId/devices')
  registerDevice(
    @Param('customerId') customerId: string,
    @Body() dto: { macAddress: string; label?: string },
    @CurrentUser() user: any,
  ) {
    return this.topupsService.registerDevice(customerId, user.tenantId, dto.macAddress, dto.label);
  }

  @Delete('customer-devices/:deviceId')
  unregisterDevice(@Param('deviceId') deviceId: string, @CurrentUser() user: any) {
    return this.topupsService.unregisterDevice(deviceId, user.tenantId);
  }

  /* ---- Entitlements (voucher-free top-ups) ---- */

  @Get('customers/:customerId/entitlements')
  listEntitlements(@Param('customerId') customerId: string) {
    return this.topupsService.listEntitlements(customerId);
  }

  @Post('customer-devices/:deviceId/topup')
  topup(
    @Param('deviceId') deviceId: string,
    @Body() dto: { packageId?: string; dataLimitMb?: number; rateLimitKbps?: number; durationDays?: number },
    @CurrentUser() user: any,
  ) {
    return this.topupsService.topup(deviceId, user.tenantId, dto);
  }

  @Post('entitlements/:entitlementId/revoke')
  revoke(@Param('entitlementId') entitlementId: string, @CurrentUser() user: any) {
    return this.topupsService.revoke(entitlementId, user.tenantId);
  }
}
