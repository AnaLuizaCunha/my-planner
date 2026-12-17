import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    // Starts PostgreSQL in a container once for every test file.
    globalSetup: ['test/global-setup.ts'],
    // Generous for the slow-database test, which must still answer within 5 s.
    testTimeout: 10_000,
  },
});
