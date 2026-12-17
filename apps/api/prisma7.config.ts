import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 does not load .env. Locally it lives at the repo root (pnpm runs the
// API scripts from apps/api); in CI and containers the variables come from the
// environment.
const rootEnvFile = '../../.env';
if (existsSync(rootEnvFile)) process.loadEnvFile(rootEnvFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // process.env, not Prisma's env(): `prisma generate` must run without a
  // database URL, as in `pnpm install` on CI.
  datasource: { url: process.env['DATABASE_URL'] },
});
