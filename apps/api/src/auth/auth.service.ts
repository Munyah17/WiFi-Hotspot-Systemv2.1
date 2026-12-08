import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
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
    };

    return this.generateTokens(user);
  }

  async login(dto: LoginDto) {
    // TODO: Validate credentials against Supabase
    const user = {
      id: 'user-id',
      email: dto.email,
      firstName: 'User',
      lastName: 'Name',
      tenantId: 'tenant-id',
      role: 'admin',
    };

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
