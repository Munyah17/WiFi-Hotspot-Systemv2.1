import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import type { PlanId } from '../trials/trials.service';

/**
 * Super Admin platform directory.
 *
 * The super admin is a platform-level identity, not a tenant user — it can
 * never be deleted, suspended, or demoted. It exists to operate, monitor and
 * support the service itself.
 *
 * TODO: persist to Supabase. Suggested tables:
 *   platform_tenants(tenant_id, name, owner_email, owner_phone, plan, status, created_at)
 *   platform_impersonation_log(id, super_admin_id, tenant_id, started_at, reason)
 * The super admin account itself lives in a `platform_admins` table with a
 * hard guard rejecting DELETE/role-change on the root row.
 */

export interface TenantRecord {
  tenantId: string;
  name: string;
  ownerEmail: string;
  ownerName?: string;
  plan: PlanId;
  status: 'trialing' | 'active' | 'suspended';
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface ImpersonationRecord {
  id: string;
  superAdminId: string;
  tenantId: string;
  tenantName: string;
  startedAt: string;
}

export const SUPER_ADMIN_ID = 'sa-munyah';

@Injectable()
export class AdminService {
  private tenants = new Map<string, TenantRecord>();
  private impersonations: ImpersonationRecord[] = [];
  private superAdminPasswordHash: string | null = null;

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {
    this.seed();
  }

  private seed() {
    const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
    const seeds: TenantRecord[] = [
      { tenantId: 'tenant-id', name: 'HotspotCloud HQ', ownerEmail: 'admin@hotspotcloud.com', ownerName: 'Platform Owner', plan: 'business', status: 'active', createdAt: ago(120), lastLoginAt: ago(0) },
      { tenantId: 'seed-vicfalls', name: 'Vic Falls Lodge Group', ownerEmail: 'ops@vicfallslodge.co.zw', ownerName: 'Tendai Moyo', plan: 'enterprise', status: 'active', createdAt: ago(64), lastLoginAt: ago(1) },
      { tenantId: 'seed-bulawayo-cafe', name: 'Bulawayo Cyber Café', ownerEmail: 'owner@byocafe.co.zw', ownerName: 'Nomsa Dube', plan: 'basic', status: 'active', createdAt: ago(38), lastLoginAt: ago(2) },
      { tenantId: 'seed-harare-estates', name: 'Harare Smart Estates', ownerEmail: 'it@hsestates.co.zw', ownerName: 'Kuda Chiweshe', plan: 'trial', status: 'trialing', createdAt: ago(3), lastLoginAt: ago(0) },
      { tenantId: 'seed-mutare-uni', name: 'Mutare Campus WiFi', ownerEmail: 'netadmin@mutarecampus.ac.zw', ownerName: 'Rudo Nyoni', plan: 'trial', status: 'trialing', createdAt: ago(9), lastLoginAt: ago(4) },
      { tenantId: 'seed-gweru-wisp', name: 'Gweru Metro WISP', ownerEmail: 'admin@gwerumetro.net', ownerName: 'Farai Gumbo', plan: 'lifetime', status: 'active', createdAt: ago(150), lastLoginAt: ago(6) },
      { tenantId: 'seed-abuse-co', name: 'Free Trial Farms', ownerEmail: 'abuse@tempmail.io', ownerName: 'Suspicious Actor', plan: 'trial', status: 'suspended', createdAt: ago(21), lastLoginAt: ago(15) },
    ];
    for (const t of seeds) this.tenants.set(t.tenantId, t);
  }

  /** Root platform identity — seeded, cannot be deleted or demoted. */
  get superAdmin() {
    return {
      id: SUPER_ADMIN_ID,
      username: 'munyah',
      email: 'munyamuzvidziwa19@gmail.com',
      phone: '+263773909307',
      firstName: 'Munyah',
      lastName: '',
      role: 'superadmin' as const,
      tenantId: 'platform',
    };
  }

  /** True when the identifier (username or email) belongs to the super admin. */
  isSuperAdminIdentifier(identifier: string) {
    const id = identifier.trim().toLowerCase();
    return id === this.superAdmin.username || id === this.superAdmin.email;
  }

  async validateSuperAdminPassword(password: string) {
    if (!this.superAdminPasswordHash) {
      const secret =
        this.configService.get<string>('SUPER_ADMIN_PASSWORD') ||
        'change-me-super-admin';
      this.superAdminPasswordHash = await bcrypt.hash(secret, 10);
    }
    return bcrypt.compare(password, this.superAdminPasswordHash);
  }

  /** Called by auth flows so the directory reflects real account activity. */
  recordTenant(input: {
    tenantId: string;
    name?: string;
    ownerEmail: string;
    ownerName?: string;
    plan?: PlanId;
    lastLoginAt?: string;
  }) {
    const existing = this.tenants.get(input.tenantId);
    this.tenants.set(input.tenantId, {
      tenantId: input.tenantId,
      name: input.name ?? existing?.name ?? input.ownerEmail.split('@')[0],
      ownerEmail: input.ownerEmail,
      ownerName: input.ownerName ?? existing?.ownerName,
      plan: input.plan ?? existing?.plan ?? 'trial',
      status: existing?.status === 'suspended' ? 'suspended' : 'trialing',
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      lastLoginAt: input.lastLoginAt ?? existing?.lastLoginAt ?? null,
    });
  }

  touchLogin(tenantId: string) {
    const t = this.tenants.get(tenantId);
    if (t) t.lastLoginAt = new Date().toISOString();
  }

  listTenants() {
    return [...this.tenants.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getTenant(tenantId: string) {
    const t = this.tenants.get(tenantId);
    if (!t) throw new NotFoundException('Tenant not found');
    return t;
  }

  setTenantStatus(tenantId: string, status: 'active' | 'suspended') {
    const t = this.getTenant(tenantId);
    t.status = status;
    return t;
  }

  overview() {
    const tenants = this.listTenants();
    const count = (s: TenantRecord['status']) => tenants.filter(t => t.status === s).length;
    const monthly: Partial<Record<PlanId, number>> = { basic: 10, business: 20, enterprise: 50 };
    const mrr = tenants
      .filter(t => t.status !== 'suspended')
      .reduce((sum, t) => sum + (monthly[t.plan] ?? 0), 0);
    return {
      totalTenants: tenants.length,
      trialing: count('trialing'),
      active: count('active'),
      suspended: count('suspended'),
      mrrUsd: mrr,
      impersonationSessions: this.impersonations.length,
    };
  }

  listImpersonations() {
    return [...this.impersonations].reverse();
  }

  /**
   * "View as Tenant": mints a tenant-scoped token carrying the superior
   * session claims (`impersonatedBy`, `superiorSession`). The super admin's
   * own session is untouched — the client keeps it and can swap back.
   */
  async impersonate(tenantId: string, superAdminId: string) {
    const tenant = this.getTenant(tenantId);

    const record: ImpersonationRecord = {
      id: `imp-${Date.now().toString(36)}`,
      superAdminId,
      tenantId,
      tenantName: tenant.name,
      startedAt: new Date().toISOString(),
    };
    this.impersonations.push(record);

    const payload = {
      sub: `impersonated-${tenant.tenantId}`,
      email: tenant.ownerEmail,
      tenantId: tenant.tenantId,
      role: 'admin',
      impersonatedBy: superAdminId,
      superiorSession: true,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET') || 'dev-secret',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '7d',
    });

    return {
      accessToken,
      refreshToken: accessToken,
      impersonationId: record.id,
      tenant,
      user: {
        id: payload.sub,
        email: tenant.ownerEmail,
        firstName: tenant.ownerName?.split(' ')[0] ?? 'Owner',
        lastName: tenant.ownerName?.split(' ').slice(1).join(' ') ?? '',
        tenantId: tenant.tenantId,
        role: 'admin',
        superiorSession: true,
      },
    };
  }
}
