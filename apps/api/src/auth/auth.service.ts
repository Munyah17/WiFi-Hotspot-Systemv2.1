import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TrialsService } from '../trials/trials.service';
import { AdminService } from '../admin/admin.service';
import { UsersService, StoredUser } from './users.service';
import { MailService } from './mail.service';

const RESET_PURPOSE = 'password-reset';
const RESET_TTL = '30m';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private trialsService: TrialsService,
    private adminService: AdminService,
    private usersService: UsersService,
    private mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const email = this.usersService.normalizeEmail(dto.email);
    if (this.usersService.findByEmail(email)) {
      throw new ConflictException('An account with this email already exists');
    }

    const user = this.usersService.create({
      email,
      passwordHash: await bcrypt.hash(dto.password, 10),
      firstName: dto.firstName,
      lastName: dto.lastName,
      tenantName: dto.tenantName,
    });

    // Every new account starts a 14-day trial automatically.
    const trial = this.trialsService.startTrial(user.tenantId);

    this.adminService.recordTenant({
      tenantId: user.tenantId,
      name: dto.tenantName,
      ownerEmail: user.email,
      ownerName: `${dto.firstName} ${dto.lastName}`.trim(),
      plan: 'trial',
    });

    const tokens = await this.generateTokens(user);
    return {
      ...tokens,
      user: { ...tokens.user, trialEndsAt: trial.trialEndsAt },
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.username ?? dto.email;
    if (!identifier) throw new UnauthorizedException('Email or username required');

    // Super admin portal: username "munyah" or the admin email, password-checked.
    if (this.adminService.isSuperAdminIdentifier(identifier)) {
      const ok = await this.adminService.validateSuperAdminPassword(dto.password);
      if (!ok) throw new UnauthorizedException('Invalid credentials');
      return this.generateTokens(this.adminService.superAdmin);
    }

    const user = dto.email
      ? this.usersService.findByEmail(dto.email)
      : undefined;
    const passwordOk =
      user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !passwordOk) {
      throw new UnauthorizedException('Invalid credentials');
    }

    this.usersService.touchLogin(user.id);
    this.adminService.touchLogin(user.tenantId);
    return this.generateTokens(user);
  }

  /**
   * Always returns ok — callers must not learn whether an email is
   * registered. A real reset link is emailed when SMTP is configured;
   * in dev mode the link is returned to the client instead.
   */
  async forgotPassword(email: string) {
    const user = this.usersService.findByEmail(email);
    if (user) {
      const token = this.jwtService.sign(
        { sub: user.id, email: user.email, purpose: RESET_PURPOSE },
        {
          secret: this.configService.get<string>('JWT_SECRET'),
          expiresIn: RESET_TTL,
        },
      );
      const webBase =
        this.configService.get<string>('WEB_URL') || 'http://localhost:3200';
      const resetUrl = `${webBase}/reset-password?token=${token}`;
      const sent = await this.mailService.sendPasswordReset(user.email, resetUrl);
      // No SMTP configured → dev flow: hand the link back so it can be used.
      if (!sent) return { ok: true, devResetUrl: resetUrl };
    }
    return { ok: true };
  }

  async resetPassword(token: string, password: string) {
    let payload: { sub: string; purpose?: string };
    try {
      payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Reset link is invalid or expired');
    }
    if (payload.purpose !== RESET_PURPOSE) {
      throw new UnauthorizedException('Reset link is invalid or expired');
    }
    const user = this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Reset link is invalid or expired');

    this.usersService.updatePassword(user.id, await bcrypt.hash(password, 10));
    return { ok: true };
  }

  /** Fresh profile for a presented session — used by clients on boot. */
  me(payload: { sub: string; role?: string }) {
    if (payload.role === 'superadmin') {
      const sa = this.adminService.superAdmin;
      return {
        id: sa.id,
        email: sa.email,
        firstName: sa.firstName,
        lastName: sa.lastName,
        role: 'superadmin',
      };
    }
    const user = this.usersService.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Account no longer exists');
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      tenantId: user.tenantId,
      tenantName: user.tenantName,
      role: user.role,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      trial: this.trialsService.getStatus(user.tenantId),
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      const user = this.usersService.findById(payload.sub);
      if (user) return this.generateTokens(user);
      // Super admin refresh — not a registered user.
      if (payload.role === 'superadmin') {
        return this.generateTokens(this.adminService.superAdmin);
      }
      throw new Error('gone');
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async generateTokens(user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    tenantId?: string;
    role?: string;
    impersonatedBy?: string;
    superiorSession?: boolean;
  }) {
    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId || 'tenant-id',
      role: user.role || 'admin',
      ...(user.impersonatedBy ? { impersonatedBy: user.impersonatedBy } : {}),
      ...(user.superiorSession ? { superiorSession: true } : {}),
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '7d',
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '30d',
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        tenantId: payload.tenantId,
        role: payload.role,
      },
    };
  }
}
