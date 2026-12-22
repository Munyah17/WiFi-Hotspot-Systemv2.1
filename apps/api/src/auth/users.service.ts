import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface StoredUser {
  id: string;
  /** Normalized lowercase — the unique login identifier. */
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  tenantName: string;
  role: 'admin' | 'staff';
  createdAt: string;
  lastLoginAt: string | null;
}

/**
 * Account registry. In-memory like the rest of the platform store — when
 * moving to Supabase this maps to `auth.users` + `public.profiles` and the
 * maps become database queries. API shape stays the same.
 */
@Injectable()
export class UsersService {
  private byEmail = new Map<string, StoredUser>();
  private byId = new Map<string, StoredUser>();

  normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  findByEmail(email: string) {
    return this.byEmail.get(this.normalizeEmail(email));
  }

  findById(id: string) {
    return this.byId.get(id);
  }

  create(input: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    tenantName: string;
    role?: StoredUser['role'];
    tenantId?: string;
  }): StoredUser {
    const user: StoredUser = {
      id: `u-${randomUUID()}`,
      email: this.normalizeEmail(input.email),
      passwordHash: input.passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      tenantId: input.tenantId ?? `tenant-${randomUUID()}`,
      tenantName: input.tenantName,
      role: input.role ?? 'admin',
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    this.byEmail.set(user.email, user);
    this.byId.set(user.id, user);
    return user;
  }

  updatePassword(id: string, passwordHash: string) {
    const user = this.byId.get(id);
    if (user) user.passwordHash = passwordHash;
  }

  touchLogin(id: string) {
    const user = this.byId.get(id);
    if (user) user.lastLoginAt = new Date().toISOString();
  }
}
