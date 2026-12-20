import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { TrialsModule } from '../trials/trials.module';
import { DevicesModule } from '../devices/devices.module';
import { PaymentsModule } from '../payments/payments.module';
import { VouchersModule } from '../vouchers/vouchers.module';
import { CustomersModule } from '../customers/customers.module';

@Module({
  imports: [JwtModule.register({}), TrialsModule, DevicesModule, PaymentsModule, VouchersModule, CustomersModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
