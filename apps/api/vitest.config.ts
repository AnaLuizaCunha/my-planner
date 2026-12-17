import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    // Starts PostgreSQL in a container once for every test file.
    globalSetup: ['test/global-setup.ts'],
    // Generous for the slow-database test: two requests of about 2 s each.
    testTimeout: 10_000,
  },
});
