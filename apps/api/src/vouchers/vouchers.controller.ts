import { Controller, Get, Post, Body, Param, Delete, UseGuards } from '@nestjs/common';
import { VouchersService } from './vouchers.service';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { CreateBulkVoucherDto } from './dto/create-bulk-voucher.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('vouchers')
@UseGuards(JwtAuthGuard)
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.vouchersService.findAll(user.tenantId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.vouchersService.findOne(id, user.tenantId);
  }

  @Post()
  create(@Body() dto: CreateVoucherDto, @CurrentUser() user: any) {
    return this.vouchersService.create(dto, user.tenantId);
  }

  @Post('bulk')
  bulkCreate(@Body() dto: CreateBulkVoucherDto, @CurrentUser() user: any) {
    return this.vouchersService.bulkCreate(dto, user.tenantId);
  }

  @Post(':id/provision')
  provision(
    @Param('id') id: string,
    @Body() dto: { deviceIds: string[] },
    @CurrentUser() user: any,
  ) {
    return this.vouchersService.provision(id, user.tenantId, dto.deviceIds ?? []);
  }

  @Post(':id/activate')
  activate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.vouchersService.activate(id, user.tenantId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.vouchersService.revoke(id, user.tenantId);
  }
}
