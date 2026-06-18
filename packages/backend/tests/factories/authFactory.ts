import request from 'supertest';
import type { User } from '@prisma/client';
import { createApp } from '../../src/app.js';
import { createUser, type CreateUserOverrides } from './userFactory.js';
import { REFRESH_COOKIE_NAME } from '../../src/services/authService.js';

export interface AuthedUser {
  user: User;
  accessToken: string;
  refreshCookie: string;
  plainPassword: string;
}

/**
 * Creates a verified user, then logs them in through the real auth route so the
 * returned access token and refresh cookie match what a browser would have.
 * Callers pass `refreshCookie` straight into Supertest's `.set('Cookie', ...)`.
 */
export async function createAuthedUser(overrides: CreateUserOverrides = {}): Promise<AuthedUser> {
  const { user, plainPassword } = await createUser(overrides);
  const app = createApp();
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: user.email, password: plainPassword });
  if (res.status !== 200) {
    throw new Error(
      `createAuthedUser: login failed (${res.status}): ${JSON.stringify(res.body)}`,
    );
  }
  const setCookieHeader = res.headers['set-cookie'];
  const setCookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const refreshCookie =
    setCookies.find((c) => c.startsWith(`${REFRESH_COOKIE_NAME}=`)) ?? '';
  if (!refreshCookie) {
    throw new Error(
      `createAuthedUser: no ${REFRESH_COOKIE_NAME} cookie returned by /api/auth/login`,
    );
  }
  return {
    user,
    accessToken: res.body.accessToken as string,
    refreshCookie,
    plainPassword,
  };
}
