import type { Server } from 'node:http';
import { createServer, type AddressInfo, type Server as TcpServer, type Socket } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from './create-app.js';

// /status gives up on the API after 5 s, so the 503 must arrive before that.
const FRONT_TIMEOUT_MS = 5000;

async function listen(server: TcpServer): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return (server.address() as AddressInfo).port;
}

// The 503 in the contract, within the front's limit, and the API keeps serving.
async function expectDatabaseUnavailable(app: INestApplication<Server>) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const startedAt = performance.now();

    await request(app.getHttpServer())
      .get('/health')
      .expect(503)
      .expect('Content-Type', /json/)
      .expect({ status: 'degraded', database: 'unavailable' });

    expect(performance.now() - startedAt).toBeLessThan(FRONT_TIMEOUT_MS);
  }
}

describe('GET /health with the database refusing connections', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    // A port that was free a moment ago: nothing listens there anymore.
    const probe = createServer();
    const port = await listen(probe);
    await new Promise((resolve) => probe.close(resolve));

    app = await createApp(`postgresql://user:password@127.0.0.1:${port}/db`);
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  it('answers 503 with the database unavailable and keeps answering', async () => {
    await expectDatabaseUnavailable(app);
  });
});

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
    const port = await listen(silentDatabase);

    app = await createApp(`postgresql://user:password@127.0.0.1:${port}/db`);
  });

  afterAll(async () => {
    // Drop the stuck connections first, or closing the API waits for them.
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => silentDatabase.close(resolve));
    await app?.close();
    vi.unstubAllEnvs();
  });

  it('answers 503 with the database unavailable before /status gives up, and keeps answering', async () => {
    await expectDatabaseUnavailable(app);
  });
});
