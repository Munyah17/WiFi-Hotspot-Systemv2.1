import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TrialsService } from '../trials/trials.service';
import { AdminService } from '../admin/admin.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private trialsService: TrialsService,
    private adminService: AdminService,
  ) {}

  async register(dto: RegisterDto) {
    // TODO: Implement tenant and user creation with Supabase
    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const user = {
      id: 'user-id',
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      tenantName: dto.tenantName,
      tenantId: `tenant-${Date.now()}`,
    };

    // Every new account starts a 14-day trial automatically.
    const trial = this.trialsService.startTrial(user.tenantId);

    this.adminService.recordTenant({
      tenantId: user.tenantId,
      name: dto.tenantName,
      ownerEmail: dto.email,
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

    // TODO: Validate credentials against Supabase
    const user = {
      id: 'user-id',
      email: dto.email,
      firstName: 'User',
      lastName: 'Name',
      tenantId: 'tenant-id',
      role: 'admin',
    };

    this.adminService.touchLogin(user.tenantId);
    return this.generateTokens(user);
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      });
      return this.generateTokens(payload);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async generateTokens(user: any) {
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
