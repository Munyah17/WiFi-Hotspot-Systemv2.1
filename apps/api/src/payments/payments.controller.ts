import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.paymentsService.findAll(user.tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.paymentsService.findOne(id, user.tenantId);
  }

  @Post()
  create(@Body() dto: any, @CurrentUser() user: any) {
    return this.paymentsService.create(dto, user.tenantId);
  }

  @Post(':id/confirm')
  confirm(@Param('id') id: string, @CurrentUser() user: any) {
    return this.paymentsService.confirm(id, user.tenantId);
  }
}
