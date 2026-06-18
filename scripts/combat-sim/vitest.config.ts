import { defineConfig } from 'vitest/config';

// Combat-sim is a CLI script bundle, not a workspace package. This config is
// invoked from the repo root via `npx vitest --config scripts/combat-sim/vitest.config.ts`.
export default defineConfig({
  test: {
    root: __dirname,
    environment: 'node',
    globals: true,
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', 'sample-data/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html', 'json-summary'],
      include: ['**/*.ts'],
      exclude: [
        '**/*.d.ts',
        '**/*.test.ts',
        '**/*.config.ts',
        'main.ts',
        'sample-data/**',
      ],
      // Slice 6 ratchet: per-file thresholds on the modules I've covered so far.
      // Other files (simulation.ts, generator.ts, combatant.ts, ai.ts, stats.ts)
      // still need tests — see plan rev 2 Slice 5 follow-up.
      thresholds: {
        lines: 0,
        functions: 0,
        branches: 0,
        statements: 0,
        'dice.ts': { lines: 70, functions: 80, branches: 75, statements: 70 },
        'actions.ts': { lines: 95, functions: 95, branches: 90, statements: 95 },
        'combat.ts': { lines: 70, functions: 85, branches: 65, statements: 70 },
      },
    },
  },
});
