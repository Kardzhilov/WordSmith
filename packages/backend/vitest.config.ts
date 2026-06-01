import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
    globals: true,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
    // Tests share a single Postgres database; run files serially so per-file
    // truncate-in-beforeEach doesn't wipe another file's just-created data.
    fileParallelism: false,
  },
});
