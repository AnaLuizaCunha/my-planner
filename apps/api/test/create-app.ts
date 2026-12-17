import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';

// Starts the whole API, as in production, against `databaseUrl`. The API reads
// its configuration when AppModule is loaded, so the variable is set first and
// the module graph is loaded fresh for each app.
export async function createApp(databaseUrl: string): Promise<INestApplication<Server>> {
  vi.stubEnv('DATABASE_URL', databaseUrl);
  vi.resetModules();
  const { AppModule } = await import('../src/app.module.js');

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<Server>>();
  await app.init();
  return app;
}
