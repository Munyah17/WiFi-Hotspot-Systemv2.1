import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@UseGuards(SuperAdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  overview() {
    return this.adminService.overview();
  }

  @Get('tenants')
  tenants() {
    return this.adminService.listTenants();
  }

  @Get('health')
  health() {
    return this.adminService.health();
  }

  @Get('trials')
  trials() {
    return this.adminService.trials();
  }

  @Get('tenants/:tenantId')
  tenant(@Param('tenantId') tenantId: string) {
    return this.adminService.getTenant(tenantId);
  }

  @Get('tenants/:tenantId/detail')
  tenantDetail(@Param('tenantId') tenantId: string) {
    return this.adminService.tenantDetail(tenantId);
  }

  @Patch('tenants/:tenantId/status')
  setStatus(
    @Param('tenantId') tenantId: string,
    @Body('status') status: 'active' | 'suspended',
  ) {
    return this.adminService.setTenantStatus(tenantId, status);
  }

  /** View as Tenant — mint a superior session token scoped to the tenant. */
  @Post('tenants/:tenantId/impersonate')
  impersonate(
    @Param('tenantId') tenantId: string,
    @CurrentUser() user: { sub: string },
  ) {
    return this.adminService.impersonate(tenantId, user.sub);
  }

  @Get('impersonations')
  impersonations() {
    return this.adminService.listImpersonations();
  }
}
