import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import type { Env } from '../config/env.js';

// No $connect() on startup: with the database down the API must still start
// and answer 503. The adapter connects on the first query.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService<Env, true>) {
    super({
      adapter: new PrismaPg({
        connectionString: config.get('DATABASE_URL', { infer: true }),
        // Prisma 7 waits forever for a connection by default; Prisma 6 gave up after 5 s.
        connectionTimeoutMillis: 5_000,
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
