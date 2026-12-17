import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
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
