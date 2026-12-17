import { createServer, type Server as TcpServer, type Socket } from 'node:net';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// /status gives up on the API after 5 s, so the 503 must arrive before that.
const FRONT_TIMEOUT_MS = 5000;

describe('GET /health with a database that never answers', () => {
  let app: INestApplication<Server>;
  let silentDatabase: TcpServer;
  const sockets = new Set<Socket>();

  beforeAll(async () => {
    // Accepts connections and never replies: to the driver it looks like a
    // stuck PostgreSQL, the case only a timeout gets out of.
    silentDatabase = createServer((socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });
    await new Promise<void>((resolve) => silentDatabase.listen(0, '127.0.0.1', resolve));
    const { port } = silentDatabase.address() as AddressInfo;

    vi.stubEnv('DATABASE_URL', `postgresql://user:password@127.0.0.1:${port}/db`);
    const { AppModule } = await import('../src/app.module.js');

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    // Drop the stuck connections first, or closing the API waits for them.
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => silentDatabase.close(resolve));
    await app?.close();
    vi.unstubAllEnvs();
  });

  it('answers 503 with the database unavailable before /status gives up', async () => {
    const startedAt = performance.now();

    await request(app.getHttpServer())
      .get('/health')
      .expect(503)
      .expect('Content-Type', /json/)
      .expect({ status: 'degraded', database: 'unavailable' });

    expect(performance.now() - startedAt).toBeLessThan(FRONT_TIMEOUT_MS);
  });
});
