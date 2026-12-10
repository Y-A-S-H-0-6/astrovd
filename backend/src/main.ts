import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  (app.getHttpAdapter().getInstance() as any).set('trust proxy', true);

  // Enterprise Security CORS configuration:
  // Strictly permits configured FRONTEND_URL, ALLOWED_ORIGINS, and local dev origins.
  // Rejects arbitrary third-party origins to prevent cross-origin credentials hijacking.
  const rawAllowed = [
    process.env.FRONTEND_URL,
    process.env.ALLOWED_ORIGINS,
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]
    .filter(Boolean)
    .flatMap((val) => (val as string).split(',').map((s) => s.trim().replace(/\/$/, '')));

  const allowedOriginsSet = new Set(rawAllowed);
  const isDev = process.env.NODE_ENV !== 'production';

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      // Allow non-browser requests (Postman, server-to-server, curl)
      if (!origin) return callback(null, true);

      // Check explicit allowed origins
      if (allowedOriginsSet.has(origin)) {
        return callback(null, true);
      }

      // In dev mode, allow any localhost/127.0.0.1 port
      if (isDev && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      // Reject unauthorized origins with security audit warning
      return callback(new Error(`CORS blocked: Origin '${origin}' is not authorized.`), false);
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Accept,Authorization,X-Requested-With,Cache-Control,Pragma',
    credentials: true,
  });

  // Global API route prefix
  app.setGlobalPrefix('api');

  // Security & Cache Isolation Guard: prevent shared caching and inject defense-in-depth headers
  app.use((req: any, res: any, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

    if (
      req.path?.includes('/admin') ||
      req.headers?.authorization ||
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)
    ) {
      if (!res.getHeader('Cache-Control')) {
        res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
      }
    }
    next();
  });

  // Input validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // OpenAPI Swagger Documentation
  const config = new DocumentBuilder()
    .setTitle('Celestial Veda Astrology API')
    .setDescription(
      'Comprehensive REST API for Vedic Astrology (Kundli, Horoscopes, Ashtakoot Milan, Panchang), Tarot Readings, Numerology, and Astrologer Consultations.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 5001;
  await app.listen(port);
  console.log(`🌌 Celestial Astrology NestJS Backend running at http://localhost:${port}/api`);
  console.log(`📜 Interactive Swagger API Docs at http://localhost:${port}/api/docs`);
}

await bootstrap();
