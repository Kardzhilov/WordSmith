import { defineConfig } from 'vitest/config';

// Split into two projects per AI_Notes/planning/20260618-monorepo-unit-test-coverage.md R1:
// - `unit`: pure src-colocated tests, no DB setup, parallel.
// - `integration`: tests/ suites that share a Postgres test DB, serial, with email/auth mocks via setup.ts.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          setupFiles: ['./tests/setup.unit.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/**/*.test.ts'],
          setupFiles: ['./tests/setup.ts'],
          pool: 'forks',
          maxWorkers: 1,
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: [
        '**/*.d.ts',
        '**/*.test.ts',
        'src/server.ts',
        'src/config/env.ts',
        'src/lib/prisma.ts',
        'src/lib/logger.ts',
      ],
      // Slice 6 ratchet: thresholds set just below current measured coverage so
      // regressions fail CI but the build stays green today. Future slices
      // should ratchet upward toward plan rev 2 Tier B/C values (95/90/95/95
      // for B, 90/85/90/90 for C). See AI_Notes/planning/20260618-monorepo-
      // unit-test-coverage.md.
      thresholds: {
        lines: 65,
        functions: 70,
        branches: 50,
        statements: 65,
        // Lock in Tier B/C wins per directory.
        'src/lib/**': { lines: 90, functions: 95, branches: 80, statements: 90 },
        'src/middleware/**': { lines: 90, functions: 85, branches: 70, statements: 90 },
        'src/services/**': { lines: 80, functions: 85, branches: 60, statements: 80 },
      },
    },
  },
});
