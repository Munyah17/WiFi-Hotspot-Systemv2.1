// Canonical plan catalog — single source of truth for checkout amounts.
// `custom` is deliberately absent: negotiable pricing can't be checked out.
import type { PlanId } from '../trials/trials.service';

export interface PlanSpec {
  id: PlanId;
  name: string;
  priceUsd: number; // cents-free USD
  recurring: boolean; // monthly subscription vs once-off
  routerRange: string;
}

export const PLANS: Record<string, PlanSpec> = {
  basic: {
    id: 'basic',
    name: 'Basic — 1 router',
    priceUsd: 10,
    recurring: true,
    routerRange: '1',
  },
  business: {
    id: 'business',
    name: 'Business — 2–15 routers',
    priceUsd: 20,
    recurring: true,
    routerRange: '2-15',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise — 16–100 routers',
    priceUsd: 50,
    recurring: true,
    routerRange: '16-100',
  },
  lifetime: {
    id: 'lifetime',
    name: 'Lifetime — unlimited routers (FUP)',
    priceUsd: 500,
    recurring: false,
    routerRange: 'unlimited',
  },
};

export function getPlan(id: string): PlanSpec {
  const plan = PLANS[id];
  if (!plan) throw new Error(`Unknown or non-checkout plan: ${id}`);
  return plan;
}
