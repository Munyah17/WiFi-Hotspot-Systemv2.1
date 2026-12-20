import { Module } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CheckoutController } from './checkout.controller';
import { PaymentsModule } from '../payments/payments.module';
import { TrialsModule } from '../trials/trials.module';

@Module({
  imports: [PaymentsModule, TrialsModule],
  controllers: [CheckoutController],
  providers: [CheckoutService],
})
export class CheckoutModule {}
