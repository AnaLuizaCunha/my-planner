import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { envSchema } from './config/env.js';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // pnpm runs the API from apps/api; the .env lives at the repo root. A
      // missing file is skipped: in CI and containers the environment has it all.
      envFilePath: '../../.env',
      validationSchema: envSchema,
    }),
    // Registered here only: importing LoggerModule in another module would log
    // every request twice.
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.NODE_ENV === 'test' ? 'silent' : 'info',
        // pino-http logs every header by default, and from phase 4 on that
        // includes the session cookie. Keep only what the log line needs.
        serializers: {
          req: (req: { id: unknown; method: string; url: string }) => ({
            id: req.id,
            method: req.method,
            url: req.url,
          }),
          res: (res: { statusCode: number }) => ({
            statusCode: res.statusCode,
          }),
        },
      },
    }),
    HealthModule,
  ],
})
export class AppModule {}
