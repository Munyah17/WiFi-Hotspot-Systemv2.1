import { Controller, Get, Post, Body, Param, Headers, UseGuards } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller()
export class CheckoutController {
  constructor(private readonly checkout: CheckoutService) {}

  // ---- Stripe hosted checkout (VISA / Mastercard / AmEx)
  @Post('checkout/stripe')
  @UseGuards(JwtAuthGuard)
  stripe(@Body() body: { plan: string }, @CurrentUser() user: any) {
    return this.checkout.createStripeSession(user.tenantId, body.plan);
  }

  // ---- Paynow hosted checkout (InnBucks, OneMoney, Omari, EcoCash, cards)
  @Post('checkout/paynow/hosted')
  @UseGuards(JwtAuthGuard)
  paynowHosted(@Body() body: { plan: string }, @CurrentUser() user: any) {
    return this.checkout.createPaynowHosted(user.tenantId, body.plan);
  }

  // ---- Paynow mobile express: EcoCash USSD PIN prompt on the subscriber's phone
  @Post('checkout/paynow/ecocash')
  @UseGuards(JwtAuthGuard)
  paynowEcocash(@Body() body: { plan: string; phone: string }, @CurrentUser() user: any) {
    return this.checkout.createPaynowEcocash(user.tenantId, body.plan, body.phone);
  }

  // ---- Client polls this while the subscriber approves on their handset
  @Get('checkout/status/:reference')
  @UseGuards(JwtAuthGuard)
  status(@Param('reference') reference: string, @CurrentUser() user: any) {
    return this.checkout.paynowStatus(reference, user.tenantId);
  }

  // ---- Stripe webhook (raw body mounted in main.ts for signature verification)
  @Post('webhooks/stripe')
  stripeWebhook(@Body() rawBody: Buffer, @Headers('stripe-signature') sig: string) {
    return this.checkout.handleStripeWebhook(rawBody, sig);
  }

  // ---- Paynow result webhook (form-urlencoded to resulturl)
  @Post('webhooks/paynow')
  paynowWebhook(@Body() body: Record<string, string>) {
    return this.checkout.handlePaynowWebhook(body);
  }
}
