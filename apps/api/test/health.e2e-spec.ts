import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, inject, it, vi } from 'vitest';
import { createApp } from './create-app.js';

describe('GET /health with the database up', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    app = await createApp(inject('databaseUrl'));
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
