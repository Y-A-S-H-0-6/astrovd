import { Module, Logger } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const logger = new Logger('AuthModule');
        const configuredSecret =
          config.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
        const nodeEnv =
          config.get<string>('NODE_ENV') || process.env.NODE_ENV || 'development';
        const isProduction = nodeEnv === 'production';
        const knownFallback = 'super_secret_celestial_cosmic_key_2026';

        if (isProduction) {
          if (!configuredSecret || configuredSecret === knownFallback || configuredSecret.length < 32) {
            throw new Error(
              '[CRITICAL_SECURITY_ERROR] In production, JWT_SECRET must be explicitly configured with a cryptographically strong secret of at least 32 characters. Refusing to start server with default fallback secret.',
            );
          }
        }

        if (!configuredSecret || configuredSecret === knownFallback) {
          logger.warn(
            '⚠️ [SECURITY NOTICE] Running with development JWT_SECRET fallback. Ensure a unique, high-entropy 256-bit secret is defined in production environments.',
          );
        }

        return {
          secret: configuredSecret || knownFallback,
          signOptions: { expiresIn: '7d' },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
