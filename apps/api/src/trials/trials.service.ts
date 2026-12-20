import { ForbiddenException, Injectable } from '@nestjs/common';

const TRIAL_DAYS = 14;

export type PlanId =
  | 'trial'
  | 'basic'
  | 'business'
  | 'enterprise'
  | 'lifetime'
  | 'custom';

export interface TenantBilling {
  tenantId: string;
  plan: PlanId;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
}

export interface TrialStatus {
  plan: PlanId;
  status: 'trialing' | 'active' | 'expired';
  startedAt: string | null;
  endsAt: string | null;
  daysRemaining: number;
}

/**
 * Trial + billing registry.
 *
 * TODO: persist to Supabase. Two tables:
 *   tenant_billing(tenant_id, plan, trial_started_at, trial_ends_at)
 *   trialed_devices(fingerprint PRIMARY KEY, first_tenant_id, first_seen_at)
 *
 * `trialed_devices` must be GLOBAL (not tenant-scoped) and append-only —
 * rows are never deleted. That is what makes the anti-abuse guarantee hold:
 * once a router's hardware fingerprint touches a trial, it can never be
 * enrolled on another trial, regardless of which account tries it.
 */
@Injectable()
export class TrialsService {
  private tenants = new Map<string, TenantBilling>();
  private trialedDevices = new Map<string, { firstTenantId: string; firstSeenAt: string }>();
  private blockedTrialClaims = 0;

  startTrial(tenantId: string) {
    const started = new Date();
    const ends = new Date(started.getTime() + TRIAL_DAYS * 86400000);
    const record: TenantBilling = {
      tenantId,
      plan: 'trial',
      trialStartedAt: started.toISOString(),
      trialEndsAt: ends.toISOString(),
    };
    this.tenants.set(tenantId, record);
    return record;
  }

  setPlan(tenantId: string, plan: PlanId) {
    const existing = this.tenants.get(tenantId);
    this.tenants.set(tenantId, {
      tenantId,
      plan,
      trialStartedAt: existing?.trialStartedAt ?? null,
      trialEndsAt: existing?.trialEndsAt ?? null,
    });
  }

  getStatus(tenantId: string): TrialStatus {
    const b = this.tenants.get(tenantId);
    if (!b || !b.trialEndsAt) {
      return { plan: b?.plan ?? 'basic', status: 'active', startedAt: null, endsAt: null, daysRemaining: 0 };
    }
    const msLeft = new Date(b.trialEndsAt).getTime() - Date.now();
    const trialing = b.plan === 'trial' && msLeft > 0;
    return {
      plan: b.plan,
      status: trialing ? 'trialing' : b.plan === 'trial' ? 'expired' : 'active',
      startedAt: b.trialStartedAt,
      endsAt: b.trialEndsAt,
      daysRemaining: Math.max(0, Math.ceil(msLeft / 86400000)),
    };
  }

  /**
   * Derive a stable hardware fingerprint for a router.
   * MAC address wins (it is burned into the NIC); serial number is the
   * fallback for vendors that don't expose MAC. Normalised so formatting
   * differences (aa:bb vs AA-BB vs aabb) can't slip past the registry.
   */
  fingerprint(parts: { macAddress?: string; serialNumber?: string }): string | null {
    const mac = parts.macAddress?.toUpperCase().replace(/[^0-9A-F]/g, '');
    if (mac) return `mac:${mac}`;
    const serial = parts.serialNumber?.trim().toUpperCase();
    if (serial) return `serial:${serial}`;
    return null;
  }

  /**
   * Claim a device for a trialing tenant, or throw if the hardware has
   * already been used on a trial. Paid tenants always pass — the device is
   * only locked out of *trials*, not out of the platform.
   */
  claimDeviceForTrial(tenantId: string, fingerprint: string | null) {
    if (!fingerprint) return;
    const status = this.getStatus(tenantId);
    if (status.status !== 'trialing') return;

    if (this.trialedDevices.has(fingerprint)) {
      this.blockedTrialClaims++;
      throw new ForbiddenException(
        'This router has already been used on a free trial and cannot be ' +
          'enrolled on another trial. Upgrade to a paid plan to continue.',
      );
    }
    this.trialedDevices.set(fingerprint, {
      firstTenantId: tenantId,
      firstSeenAt: new Date().toISOString(),
    });
  }

  hasDeviceTrialed(fingerprint: string) {
    return this.trialedDevices.has(fingerprint);
  }

  /** Cross-tenant trial + abuse-shield figures for the Super Admin console. */
  platformStats() {
    const trials = [...this.tenants.values()]
      .filter((b) => b.plan === 'trial' && b.trialEndsAt)
      .map((b) => {
        const msLeft = new Date(b.trialEndsAt!).getTime() - Date.now();
        return {
          tenantId: b.tenantId,
          endsAt: b.trialEndsAt!,
          daysRemaining: Math.max(0, Math.ceil(msLeft / 86400000)),
          expired: msLeft <= 0,
        };
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
    return {
      activeTrials: trials.filter((t) => !t.expired).length,
      trials,
      registeredDevices: this.trialedDevices.size,
      blockedClaims: this.blockedTrialClaims,
    };
  }
}
