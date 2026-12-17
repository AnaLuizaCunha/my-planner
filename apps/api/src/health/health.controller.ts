import { Controller, Get, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { withTimeout } from './with-timeout.js';

// Well under the 5 s after which /status gives up on the API, so a stuck
// database shows as "database unavailable" and not as "API unreachable".
const DATABASE_TIMEOUT_MS = 2000;

type Health = { status: 'ok'; database: 'ok' };

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check(): Promise<Health> {
    try {
      await withTimeout(this.prisma.$queryRaw`SELECT 1`, DATABASE_TIMEOUT_MS);
    } catch (error) {
      // The reason goes to the log, never to the response.
      this.logger.warn({ err: error }, 'Database health check failed');
      throw new HttpException(
        { status: 'degraded', database: 'unavailable' },
        HttpStatus.SERVICE_UNAVAILABLE,
        { cause: error },
      );
    }
    return { status: 'ok', database: 'ok' };
  }
}
