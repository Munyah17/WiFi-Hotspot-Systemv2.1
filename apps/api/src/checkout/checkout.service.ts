import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { getPlan, type PlanSpec } from './plans';
import { PaymentsService } from '../payments/payments.service';
import { TrialsService, type PlanId } from '../trials/trials.service';

const STRIPE_API = 'https://api.stripe.com/v1';
const PAYNOW_INITIATE = 'https://www.paynow.co.zw/interface/initiatetransaction';

export interface CheckoutSession {
  reference: string;
  planId: PlanId;
  tenantId: string;
  method: 'stripe' | 'paynow-ecocash' | 'paynow-hosted';
  amountUsd: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  // Stripe hosted checkout URL, or Paynow browserurl for hosted checkout
  redirectUrl?: string;
  // Paynow mobile express: human instructions + upstream poll endpoint
  instructions?: string;
  pollUrl?: string;
  createdAt: string;
}

/**
 * Checkout orchestration for Stripe (hosted checkout page, card payments:
 * VISA / Mastercard / AmEx) and Paynow (EcoCash USSD express + hosted page
 * covering InnBucks, OneMoney, Omari, EcoCash, ZimSwitch etc).
 *
 * TODO: persist CheckoutSession rows to Supabase (`checkout_sessions` table)
 * instead of the in-memory map — webhook handlers depend on finding the
 * session by reference/client_reference_id.
 */
@Injectable()
export class CheckoutService {
  private sessions = new Map<string, CheckoutSession>();

  constructor(
    private config: ConfigService,
    private payments: PaymentsService,
    private trials: TrialsService,
  ) {}

  private appUrl() {
    return this.config.get<string>('WEB_APP_URL') || 'http://localhost:3200';
  }

  private apiUrl() {
    return this.config.get<string>('API_PUBLIC_URL') || 'http://localhost:3001';
  }

  private newRef() {
    return `HC${Date.now()}${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }

  private async record(
    session: Omit<CheckoutSession, 'reference' | 'status' | 'createdAt'>,
    reference?: string,
  ): Promise<CheckoutSession> {
    const s: CheckoutSession = {
      ...session,
      reference: reference ?? this.newRef(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.sessions.set(s.reference, s);
    await this.payments.create(
      {
        customerId: s.tenantId,
        amount: s.amountUsd,
        currency: 'USD',
        paymentMethod: s.method === 'stripe' ? 'card' : 'paynow',
        reference: s.reference,
      },
      s.tenantId,
    );
    return s;
  }

  // ---------------------------------------------------------------- Stripe

  /**
   * Create a Stripe hosted Checkout Session. The user is sent `url` and
   * Stripe renders the whole payment page (VISA / Mastercard / AmEx / etc).
   */
  async createStripeSession(tenantId: string, planId: string): Promise<CheckoutSession> {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    if (!key) throw new BadRequestException('Stripe is not configured (STRIPE_SECRET_KEY missing)');

    const plan = getPlan(planId);
    const base = this.appUrl();

    const params = new URLSearchParams({
      mode: plan.recurring ? 'subscription' : 'payment',
      'payment_method_types[0]': 'card',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][unit_amount]': String(plan.priceUsd * 100),
      'line_items[0][price_data][product_data][name]': `HotspotCloud ${plan.name}`,
      success_url: `${base}/dashboard/settings?billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/dashboard/settings?billing=cancelled`,
      client_reference_id: tenantId,
      'metadata[tenantId]': tenantId,
      'metadata[plan]': plan.id,
    });

    if (plan.recurring) {
      params.set('line_items[0][price_data][recurring][interval]', 'month');
    }

    const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const data = (await res.json()) as any;
    if (!res.ok) {
      throw new BadRequestException(data?.error?.message || 'Stripe session creation failed');
    }

    const s = await this.record({
      planId: plan.id,
      tenantId,
      method: 'stripe',
      amountUsd: plan.priceUsd,
      redirectUrl: data.url,
      pollUrl: data.id, // store Stripe session id for correlation
    });
    return s;
  }

  /**
   * Verify the Stripe webhook signature (v1 scheme) and apply the event.
   * `rawBody` must be the exact bytes Stripe sent — see express.raw() in main.ts.
   */
  async handleStripeWebhook(rawBody: Buffer, sigHeader: string) {
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!secret) throw new BadRequestException('STRIPE_WEBHOOK_SECRET not configured');

    const parts = Object.fromEntries(
      sigHeader.split(',').map(kv => kv.split('=') as [string, string]),
    );
    const ts = parts['t'];
    const v1 = parts['v1'];
    if (!ts || !v1) throw new UnauthorizedException('Malformed Stripe-Signature header');

    if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) {
      throw new UnauthorizedException('Stripe webhook timestamp outside tolerance');
    }
    const expected = createHmac('sha256', secret)
      .update(`${ts}.${rawBody.toString('utf8')}`)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(v1);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid Stripe webhook signature');
    }

    const event = JSON.parse(rawBody.toString('utf8')) as any;
    if (event.type === 'checkout.session.completed') {
      const obj = event.data.object;
      const tenantId = obj.client_reference_id || obj.metadata?.tenantId;
      const planId = obj.metadata?.plan as PlanId | undefined;
      if (tenantId && planId) {
        this.trials.setPlan(tenantId, planId);
      }
      for (const s of this.sessions.values()) {
        if (s.method === 'stripe' && s.pollUrl === obj.id) {
          s.status = 'paid';
        }
      }
    }
    return { received: true };
  }

  // ---------------------------------------------------------------- Paynow

  private paynowConfig() {
    const id = this.config.get<string>('PAYNOW_INTEGRATION_ID');
    const key = this.config.get<string>('PAYNOW_INTEGRATION_KEY');
    if (!id || !key) {
      throw new BadRequestException(
        'Paynow is not configured (PAYNOW_INTEGRATION_ID / PAYNOW_INTEGRATION_KEY missing)',
      );
    }
    return { id, key };
  }

  /**
   * Paynow hash: SHA512 of the concatenated field values (in canonical order)
   * with the integration key appended. Uppercase hex.
   */
  private paynowHash(values: string[], key: string) {
    return createHash('sha512')
      .update(values.join('') + key)
      .digest('hex')
      .toUpperCase();
  }

  private async paynowInitiate(
    plan: PlanSpec,
    opts: { method?: 'ecocash'; phone?: string },
    tenantId: string,
  ) {
    const { id, key } = this.paynowConfig();
    const base = this.appUrl();
    const reference = this.newRef();

    const fields: Record<string, string> = {
      id,
      reference,
      amount: plan.priceUsd.toFixed(2),
      returnurl: `${base}/dashboard/settings?billing=success&ref=${reference}`,
      resulturl: `${this.apiUrl()}/webhooks/paynow`,
      status: 'Message',
    };
    if (opts.phone) fields.phone = opts.phone;
    if (opts.method) fields.method = opts.method;

    // Paynow hashes the field values in the order they appear in the
    // request, with the integration key appended (SHA512, uppercase).
    fields.hash = this.paynowHash(Object.values(fields), key);

    const res = await fetch(PAYNOW_INITIATE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(fields),
    });
    const data = new URLSearchParams(await res.text());
    if ((data.get('status') || '').toLowerCase() !== 'ok') {
      throw new BadRequestException(data.get('error') || 'Paynow initiation failed');
    }
    return {
      reference,
      browserUrl: data.get('browserurl') ?? undefined,
      pollUrl: data.get('pollurl') ?? undefined,
      instructions: data.get('instructions') ?? undefined,
      status: data.get('status'),
    };
  }

  /** Paynow hosted checkout — redirect user; they pick InnBucks / OneMoney / Omari / EcoCash / cards on Paynow's page. */
  async createPaynowHosted(tenantId: string, planId: string): Promise<CheckoutSession> {
    const plan = getPlan(planId);
    const r = await this.paynowInitiate(plan, {}, tenantId);
    if (!r.browserUrl) throw new BadRequestException('Paynow did not return a checkout URL');
    return this.record(
      {
        planId: plan.id,
        tenantId,
        method: 'paynow-hosted',
        amountUsd: plan.priceUsd,
        redirectUrl: r.browserUrl,
        pollUrl: r.pollUrl,
        instructions: r.instructions,
      },
      r.reference,
    );
  }

  /**
   * Paynow mobile express (EcoCash): the subscriber's phone gets a USSD
   * popup asking for their wallet PIN — no redirect needed.
   */
  async createPaynowEcocash(
    tenantId: string,
    planId: string,
    phone: string,
  ): Promise<CheckoutSession> {
    if (!/^(\+?263|0)7[78]\d{7}$/.test(phone.trim())) {
      throw new BadRequestException('Enter a valid EcoCash number (e.g. 0771234567)');
    }
    const plan = getPlan(planId);
    const r = await this.paynowInitiate(plan, { method: 'ecocash', phone: phone.trim() }, tenantId);
    return this.record(
      {
        planId: plan.id,
        tenantId,
        method: 'paynow-ecocash',
        amountUsd: plan.priceUsd,
        pollUrl: r.pollUrl,
        instructions:
          r.instructions ||
          'Check your phone — approve the payment by entering your EcoCash PIN in the USSD prompt.',
      },
      r.reference,
    );
  }

  /** Poll a pending Paynow session; promotes it to paid when upstream confirms. */
  async paynowStatus(reference: string, tenantId: string) {
    const s = this.sessions.get(reference);
    if (!s || s.tenantId !== tenantId) throw new NotFoundException('Checkout session not found');
    if (s.status === 'pending' && s.pollUrl) {
      const res = await fetch(s.pollUrl);
      const data = new URLSearchParams(await res.text());
      const upstream = (data.get('status') || '').toLowerCase();
      if (upstream === 'paid') {
        s.status = 'paid';
        this.trials.setPlan(tenantId, s.planId);
      } else if (['cancelled', 'failed', 'disputed', 'refunded'].includes(upstream)) {
        s.status = upstream === 'cancelled' ? 'cancelled' : 'failed';
      }
    }
    return {
      reference: s.reference,
      status: s.status,
      instructions: s.instructions,
    };
  }

  /**
   * Paynow result webhook (server→server, form-urlencoded to resulturl).
   * Hash covers: reference, paynowreference, amount, status, pollurl (+ key).
   */
  async handlePaynowWebhook(body: Record<string, string>) {
    const { key } = this.paynowConfig();
    const fields = {
      reference: body.reference ?? '',
      paynowreference: body.paynowreference ?? '',
      amount: body.amount ?? '',
      status: body.status ?? '',
      pollurl: body.pollurl ?? '',
    };
    const expected = this.paynowHash(
      [fields.reference, fields.paynowreference, fields.amount, fields.status, fields.pollurl],
      key,
    );
    if ((body.hash ?? '').toUpperCase() !== expected) {
      throw new UnauthorizedException('Invalid Paynow hash');
    }
    const s = this.sessions.get(fields.reference);
    if (s) {
      if (fields.status.toLowerCase() === 'paid') {
        s.status = 'paid';
        this.trials.setPlan(s.tenantId, s.planId);
      } else {
        s.status = 'failed';
      }
    }
    return { received: true };
  }

  getSession(reference: string, tenantId: string) {
    const s = this.sessions.get(reference);
    if (!s || s.tenantId !== tenantId) throw new NotFoundException('Checkout session not found');
    return s;
  }
}
