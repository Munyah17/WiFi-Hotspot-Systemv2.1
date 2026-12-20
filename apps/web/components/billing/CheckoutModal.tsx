'use client';

import { useState } from 'react';
import { CreditCard, Smartphone, Globe, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { billingApi, ApiError } from '@/lib/api';

export interface CheckoutPlan {
  id: string;
  name: string;
  priceUsd: number;
  routerRange: string;
  recurring: boolean;
}

type Method = 'stripe' | 'ecocash' | 'paynow-hosted';
type Stage = 'pick' | 'ecocash-phone' | 'ecocash-wait' | 'done' | 'failed';

const methods: { id: Method; icon: typeof CreditCard; title: string; desc: string }[] = [
  {
    id: 'stripe',
    icon: CreditCard,
    title: 'Card — VISA, Mastercard, AmEx',
    desc: 'Stripe secure hosted checkout',
  },
  {
    id: 'ecocash',
    icon: Smartphone,
    title: 'EcoCash',
    desc: 'Approve with your PIN via USSD prompt on your phone',
  },
  {
    id: 'paynow-hosted',
    icon: Globe,
    title: 'Paynow Checkout',
    desc: 'InnBucks, OneMoney, Omari, EcoCash & more',
  },
];

export function CheckoutModal({
  plan,
  onClose,
  onSuccess,
}: {
  plan: CheckoutPlan | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [stage, setStage] = useState<Stage>('pick');
  const [method, setMethod] = useState<Method | null>(null);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [instructions, setInstructions] = useState('');
  const [busy, setBusy] = useState(false);

  if (!plan) return null;

  const startStripe = async () => {
    setBusy(true);
    setError('');
    try {
      const s = await billingApi.stripeCheckout(plan.id);
      if (s.redirectUrl) window.location.href = s.redirectUrl;
      else throw new Error('Stripe did not return a checkout URL');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not start Stripe checkout');
      setBusy(false);
    }
  };

  const startPaynowHosted = async () => {
    setBusy(true);
    setError('');
    try {
      const s = await billingApi.paynowHosted(plan.id);
      if (s.redirectUrl) window.location.href = s.redirectUrl;
      else throw new Error('Paynow did not return a checkout URL');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not start Paynow checkout');
      setBusy(false);
    }
  };

  const startEcocash = async () => {
    setBusy(true);
    setError('');
    try {
      const s = await billingApi.paynowEcocash(plan.id, phone);
      setInstructions(
        s.instructions ||
          'Check your phone — approve the payment by entering your EcoCash PIN in the USSD prompt.',
      );
      setStage('ecocash-wait');
      pollStatus(s.reference);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not start EcoCash payment');
    } finally {
      setBusy(false);
    }
  };

  const pollStatus = (reference: string) => {
    const t = setInterval(async () => {
      try {
        const s = await billingApi.checkoutStatus(reference);
        if (s.status === 'paid') {
          clearInterval(t);
          setStage('done');
          onSuccess();
        } else if (s.status === 'failed' || s.status === 'cancelled') {
          clearInterval(t);
          setStage('failed');
          setError('Payment was cancelled or failed. Try again.');
        }
      } catch {
        // keep polling through transient errors
      }
    }, 4000);
    setTimeout(() => clearInterval(t), 5 * 60_000); // stop after 5 min
  };

  const pick = (m: Method) => {
    setMethod(m);
    setError('');
    if (m === 'ecocash') setStage('ecocash-phone');
    else if (m === 'stripe') startStripe();
    else startPaynowHosted();
  };

  return (
    <Modal isOpen={!!plan} onClose={onClose} title={`Checkout — ${plan.name}`}>
      <p className="mb-4 text-sm text-muted">
        {plan.recurring ? `$${plan.priceUsd}/month` : `$${plan.priceUsd} once-off`} ·{' '}
        {plan.routerRange} router{plan.routerRange === '1' ? '' : 's'}
      </p>

      {error && (
            <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </p>
          )}

      {stage === 'pick' && (
        <div className="space-y-2.5">
          {methods.map(m => (
            <button
              key={m.id}
              onClick={() => pick(m.id)}
              disabled={busy}
              className="group flex w-full items-center gap-3 rounded-xl border border-line bg-field p-4 text-left transition-all hover:border-brand-300 hover:bg-brand-50/50 disabled:opacity-50 dark:hover:border-brand-500/40 dark:hover:bg-brand-500/5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-600/15 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/25">
                {busy && method === m.id ? <Loader2 size={17} className="animate-spin" /> : <m.icon size={17} />}
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-semibold text-foreground">{m.title}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-muted">{m.desc}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {stage === 'ecocash-phone' && (
        <div className="space-y-4">
          <Input
            label="EcoCash phone number"
            placeholder="0771234567"
            value={phone}
            onChange={e => setPhone(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setStage('pick')}
              className="rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-raised"
            >
              Back
            </button>
            <button
              onClick={startEcocash}
              disabled={busy || !phone.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-500 disabled:opacity-50"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Smartphone size={15} />}
              Send payment prompt
            </button>
          </div>
        </div>
      )}

      {stage === 'ecocash-wait' && (
        <div className="flex flex-col items-center py-6 text-center">
          <Loader2 size={28} className="animate-spin text-brand-500" />
          <p className="mt-4 text-sm font-medium text-foreground">Waiting for approval…</p>
          <p className="mt-1.5 max-w-xs text-[12.5px] leading-relaxed text-muted">{instructions}</p>
        </div>
      )}

      {stage === 'done' && (
        <div className="flex flex-col items-center py-6 text-center">
          <CheckCircle2 size={32} className="text-emerald-500" />
          <p className="mt-3 text-sm font-semibold text-foreground">Payment confirmed</p>
          <p className="mt-1 text-[12.5px] text-muted">Your plan is now active.</p>
        </div>
      )}

      {stage === 'failed' && (
        <div className="flex flex-col items-center py-6 text-center">
          <XCircle size={32} className="text-red-500" />
          <p className="mt-3 text-sm font-semibold text-foreground">Payment not completed</p>
          <button
            onClick={() => { setStage('pick'); setError(''); }}
            className="mt-4 rounded-lg border border-line bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-raised"
          >
            Try again
          </button>
        </div>
      )}
    </Modal>
  );
}
