import { defineConfig } from 'vitest/config';

// Shared package is type-only at present. The conformance fixture lives next
// to apiContracts.ts and asserts backend response shapes and frontend service
// shapes assign to the same exported contract types. See plan rev 2 R4.
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: ['**/*.d.ts', '**/*.test.ts'],
      thresholds: {
        lines: 0,
        functions: 0,
        branches: 0,
        statements: 0,
      },
    },
  },
});
