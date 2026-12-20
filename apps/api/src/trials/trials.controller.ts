import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { TrialsService, type PlanId } from './trials.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class TrialsController {
  constructor(private readonly trialsService: TrialsService) {}

  @Get('trial')
  getTrialStatus(@CurrentUser() user: any) {
    return this.trialsService.getStatus(user.tenantId);
  }

  @Post('upgrade')
  upgrade(@Body() body: { plan: PlanId }, @CurrentUser() user: any) {
    this.trialsService.setPlan(user.tenantId, body.plan);
    return this.trialsService.getStatus(user.tenantId);
  }
}
