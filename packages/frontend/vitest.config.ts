import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

/**
 * Standalone Vitest config — does NOT merge with vite.config.ts so the PWA
 * plugin, docs-processed middleware, and static-copy step do not run during
 * tests. See AI_Notes/planning/20260618-monorepo-unit-test-coverage.md.
 *
 * Tier A thresholds only at this stage; later slices raise them.
 */
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    pool: 'threads',
    include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    setupFiles: ['./tests/setupTests.ts'],
    server: {
      deps: {
        // MUI's internal Transition.mjs does a directory-import of
        // react-transition-group that Node's strict ESM resolver rejects.
        // Bundle MUI and react-transition-group through Vite during tests so
        // Vite's resolver handles those subpaths the same way it does in prod.
        inline: [/@mui\//, /react-transition-group/],
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        '**/*.d.ts',
        '**/*.test.{ts,tsx}',
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/assets/**',
        'src/data/generated/**',
        'src/**/*.module.css',
        'src/**/*.css',
      ],
      // Slice 6 ratchet. Global thresholds stay at 0 because Slice 4 (components,
      // hooks, contexts) was deferred; enforcing a global value would either be
      // misleadingly low or break the build. Per-directory thresholds lock in
      // Tier A wins for logic and utils, and the Tier D wins for the services
      // covered in Slice 3.
      thresholds: {
        lines: 0,
        functions: 0,
        branches: 0,
        statements: 0,
        'src/logic/*.ts': {
          lines: 90,
          functions: 90,
          branches: 70,
          statements: 90,
        },
        'src/logic/combat/**': {
          lines: 90,
          functions: 90,
          branches: 70,
          statements: 90,
        },
        'src/utils/{characterStatsUtils,colorUtils,cookieUtils,diceUtils,monsterUtils}.ts': {
          lines: 65,
          functions: 55,
          branches: 60,
          statements: 65,
        },
      },
    },
  },
});
