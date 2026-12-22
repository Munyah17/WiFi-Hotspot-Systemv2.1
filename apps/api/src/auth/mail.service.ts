import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

/**
 * Outbound mail. With SMTP_* env vars set it sends real email via
 * nodemailer; without them it logs the link and reports `sent: false` so
 * the API can surface a dev-mode reset URL to the client.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly from: string;

  constructor(private config: ConfigService) {
    const host = this.config.get<string>('SMTP_HOST');
    this.from = this.config.get<string>('SMTP_FROM') || 'HotspotCloud <no-reply@hotspotcloud.app>';
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(this.config.get<string>('SMTP_PORT')) || 587,
        secure: this.config.get<string>('SMTP_SECURE') === 'true',
        auth: this.config.get<string>('SMTP_USER')
          ? {
              user: this.config.get<string>('SMTP_USER'),
              pass: this.config.get<string>('SMTP_PASS'),
            }
          : undefined,
      });
    }
  }

  get enabled() {
    return this.transporter !== null;
  }

  /** Returns true when a real email went out, false in dev-fallback mode. */
  async sendPasswordReset(to: string, resetUrl: string): Promise<boolean> {
    if (!this.transporter) {
      this.logger.log(`[dev mail] password reset for ${to}: ${resetUrl}`);
      return false;
    }
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Reset your HotspotCloud password',
      text: `Reset your password within 30 minutes:\n\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
      html: `<p>Reset your password within 30 minutes:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you didn't request this, ignore this email.</p>`,
    });
    return true;
  }
}
