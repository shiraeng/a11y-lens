import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      DATA_DIR: '.test-data',
      ALLOW_PRIVATE_URLS: 'true',
    },
  },
});
