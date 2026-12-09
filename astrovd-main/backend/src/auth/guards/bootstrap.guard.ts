import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class BootstrapGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const serverKey = process.env.SUPERADMIN_BOOTSTRAP_KEY;

    if (!serverKey || !serverKey.trim()) {
      throw new UnauthorizedException(
        'Superadmin bootstrap is disabled: SUPERADMIN_BOOTSTRAP_KEY is not configured on the server.',
      );
    }

    const providedKey =
      request.headers['x-bootstrap-key'] ||
      request.headers['x-superadmin-bootstrap-key'] ||
      request.headers['authorization']?.replace(/^Bearer\s+/i, '');

    if (!providedKey || typeof providedKey !== 'string') {
      throw new UnauthorizedException(
        'Missing bootstrap authorization key. Please provide the key in the x-bootstrap-key header.',
      );
    }

    if (providedKey.trim() !== serverKey.trim()) {
      throw new UnauthorizedException('Invalid bootstrap authorization key.');
    }

    return true;
  }
}

