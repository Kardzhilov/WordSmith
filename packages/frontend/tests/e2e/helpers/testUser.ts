import type { APIRequestContext } from '@playwright/test';
import { request as playwrightRequest } from '@playwright/test';
import { forceDeleteUser, markEmailVerified } from './prismaTestHelper';

const TEST_PASSWORD = 'e2e-test-password-1234';

export interface TestUser {
  email: string;
  password: string;
  displayName: string;
}

const appBase = (): string =>
  (process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:5173').replace(
    /\/$/,
    '',
  );

let counter = 0;

/** Generate a unique email for an isolated test. */
export function uniqueEmail(prefix = 'e2e'): string {
  counter += 1;
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}+${stamp}-${counter}-${rand}@wordsmith.test`;
}

/**
 * Register a new user via the real API, then mark them verified directly in
 * the DB so login works. Returns the credentials.
 *
 * If the email already exists (leaked from a previous run), forcefully wipes
 * it first.
 */
export async function createTestUser(opts: { displayName?: string } = {}): Promise<TestUser> {
  const email = uniqueEmail();
  const password = TEST_PASSWORD;
  const displayName = opts.displayName ?? 'E2E Tester';

  await forceDeleteUser(email);

  const ctx = await playwrightRequest.newContext({ baseURL: appBase() });
  try {
    const res = await ctx.post('/api/auth/register', {
      data: { email, password, displayName },
    });
    if (res.status() !== 202) {
      throw new Error(`register failed: ${res.status()} ${await res.text()}`);
    }
  } finally {
    await ctx.dispose();
  }

  await markEmailVerified(email);
  return { email, password, displayName };
}

/**
 * Log a user in via the API and return their access token + cookie jar
 * (in a fresh request context).
 */
export async function apiLogin(user: TestUser): Promise<{
  ctx: APIRequestContext;
  accessToken: string;
}> {
  const ctx = await playwrightRequest.newContext({ baseURL: appBase() });
  const res = await ctx.post('/api/auth/login', {
    data: { email: user.email, password: user.password },
  });
  if (res.status() !== 200) {
    await ctx.dispose();
    throw new Error(`login failed: ${res.status()} ${await res.text()}`);
  }
  const body = (await res.json()) as { accessToken: string };
  return { ctx, accessToken: body.accessToken };
}

/**
 * Delete a user account via the real DELETE /api/auth/me endpoint. Falls
 * back to a direct DB delete if the API call fails.
 */
export async function deleteTestUser(user: TestUser): Promise<void> {
  try {
    const { ctx, accessToken } = await apiLogin(user);
    try {
      await ctx.delete('/api/auth/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } finally {
      await ctx.dispose();
    }
  } catch {
    // If login failed (test already deleted the account), fall back to DB.
  }
  await forceDeleteUser(user.email);
}
