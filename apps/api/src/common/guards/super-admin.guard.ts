import { ForbiddenException, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

/**
 * Routes under the platform admin surface require the root super admin
 * session itself — a tenant admin role is not enough, and an impersonation
 * token (role: admin) can never call these endpoints.
 */
@Injectable()
export class SuperAdminGuard extends JwtAuthGuard {
  handleRequest(err: any, user: any) {
    const u = super.handleRequest(err, user);
    if (u.role !== 'superadmin') {
      throw new ForbiddenException('Super admin access required');
    }
    return u;
  }
}
