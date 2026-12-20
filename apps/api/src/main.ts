import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { raw } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Stripe signature verification needs the raw request bytes.
  app.use('/webhooks/stripe', raw({ type: '*/*' }));

  app.use(helmet());
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  app.enableCors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3200')
      .split(',')
      .map(o => o.trim()),
    credentials: true,
  });

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`API running on http://localhost:${port}`);
}
bootstrap();
