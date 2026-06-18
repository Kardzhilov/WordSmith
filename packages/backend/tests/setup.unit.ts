/**
 * Vitest setup for the backend `unit` project.
 *
 * Unlike `tests/setup.ts` (integration project), this file does NOT touch the
 * database. Its job is to set the env vars required for backend modules to
 * import cleanly — primarily the JWT secrets that env.ts's Zod schema enforces
 * at server boot time, and an explicit silent logger level.
 */
import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ??
  'unit-access-secret-change-me-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ??
  'unit-refresh-secret-change-me-at-least-32-characters-long';
process.env.JWT_ACCESS_TTL_SECONDS = process.env.JWT_ACCESS_TTL_SECONDS ?? '900';
process.env.JWT_REFRESH_TTL_SECONDS =
  process.env.JWT_REFRESH_TTL_SECONDS ?? '2592000';
process.env.RATE_LIMIT_AUTH_MAX = process.env.RATE_LIMIT_AUTH_MAX ?? '10000';
process.env.RATE_LIMIT_GLOBAL_MAX = process.env.RATE_LIMIT_GLOBAL_MAX ?? '10000';
process.env.RATE_LIMIT_WINDOW_MS = process.env.RATE_LIMIT_WINDOW_MS ?? '60000';
process.env.FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';
process.env.PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'http://localhost:3000';
process.env.SMTP_HOST = process.env.SMTP_HOST ?? 'localhost';
process.env.SMTP_PORT = process.env.SMTP_PORT ?? '1025';
// Avoid accidentally pointing unit tests at the dev DB. Unit tests do NOT
// touch Prisma; if any test imports prisma.ts transitively, the URL is still
// pointed at the throwaway test DB.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  process.env.DATABASE_URL ??
  'postgresql://wordsmith:wordsmith@localhost:5432/wordsmith_test';
