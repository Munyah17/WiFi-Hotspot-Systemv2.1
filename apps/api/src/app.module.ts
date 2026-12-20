import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { DevicesModule } from './devices/devices.module';
import { VouchersModule } from './vouchers/vouchers.module';
import { PackagesModule } from './packages/packages.module';
import { CustomersModule } from './customers/customers.module';
import { PaymentsModule } from './payments/payments.module';
import { VendorsModule } from './vendors/vendors.module';
import { TrialsModule } from './trials/trials.module';
import { CheckoutModule } from './checkout/checkout.module';
import { AdminModule } from './admin/admin.module';
import { TopupsModule } from './topups/topups.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    AuthModule,
    DevicesModule,
    VouchersModule,
    PackagesModule,
    CustomersModule,
    PaymentsModule,
    VendorsModule,
    TrialsModule,
    CheckoutModule,
    AdminModule,
    TopupsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
