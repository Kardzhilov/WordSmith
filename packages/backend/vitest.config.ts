import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    setupFiles: ['./tests/setup.ts'],
    globals: true,
    pool: 'forks',
    // Vitest 4: poolOptions removed. Cap workers to 1 so all test files share
    // one fork (was poolOptions.forks.singleFork: true). Keep isolate=true so
    // each file gets a fresh module graph — the email mock relies on it.
    maxWorkers: 1,
    // Tests share a single Postgres database; run files serially so per-file
    // truncate-in-beforeEach doesn't wipe another file's just-created data.
    fileParallelism: false,
  },
});
