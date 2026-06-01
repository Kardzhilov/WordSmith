/**
 * Vitest setup: ensure a clean database before each test file.
 * Uses TRUNCATE on every public table, with CASCADE.
 */

// Load .env so JWT secrets, SMTP, etc. are available to the backend env schema.
import 'dotenv/config';

// Tests exercise the verification-email flow, so disable the dev-only
// auto-verify shortcut regardless of what .env says.
process.env.AUTO_VERIFY_EMAIL = 'false';

// Multiple test files share a single fork; bump auth rate limits high enough
// that aggregate login/register calls don't trip the limiter.
process.env.RATE_LIMIT_AUTH_MAX = process.env.RATE_LIMIT_AUTH_MAX ?? '10000';
process.env.RATE_LIMIT_GLOBAL_MAX = process.env.RATE_LIMIT_GLOBAL_MAX ?? '10000';

// Always run tests against a dedicated test database, never the dev DB.
// Override BEFORE importing prisma so the client connects to the right DB.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://wordsmith:wordsmith@localhost:5432/wordsmith_test';

if (!/test/i.test(process.env.DATABASE_URL)) {
  throw new Error(
    `Refusing to run tests against non-test database: ${process.env.DATABASE_URL}. ` +
      `Test DB name must contain "test".`,
  );
}

import { beforeEach, vi } from 'vitest';
import { prisma } from '../src/lib/prisma.js';

async function resetDb() {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT LIKE '_prisma_%'
  `;
  if (tables.length === 0) return;
  const names = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE;`);
}

// Capture sent emails so tests can read verification/reset tokens.
type CapturedMail = { to: string; subject: string; text: string };
const captured: CapturedMail[] = [];

vi.mock('../src/services/emailService.js', () => ({
  sendVerificationEmail: vi.fn(async (to: string, token: string, displayName: string) => {
    captured.push({ to, subject: 'Verify your WordSmith account', text: `verify:${token}:${displayName}` });
  }),
  sendPasswordResetEmail: vi.fn(async (to: string, token: string, displayName: string) => {
    captured.push({ to, subject: 'Reset your WordSmith password', text: `reset:${token}:${displayName}` });
  }),
  sendMigrationCompleteEmail: vi.fn(async () => {}),
}));

export function consumeMail(): CapturedMail[] {
  return captured.splice(0);
}

beforeEach(async () => {
  captured.length = 0;
  await resetDb();
});
