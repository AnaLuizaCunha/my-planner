import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, inject, it, vi } from 'vitest';

describe('GET /health with the database up', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    // The API reads its configuration when AppModule is loaded, so set the
    // variable first and import afterwards.
    vi.stubEnv('DATABASE_URL', inject('databaseUrl'));
    const { AppModule } = await import('../src/app.module.js');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  it('answers 200 with the API and the database ok, without authentication', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect('Content-Type', /json/)
      .expect({ status: 'ok', database: 'ok' });
  });
});
