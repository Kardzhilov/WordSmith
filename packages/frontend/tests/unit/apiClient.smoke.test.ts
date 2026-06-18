// Slice 0 hard gate: prove MSW intercepts apiClient fetches in jsdom.
import { describe, it, expect, beforeEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '../setupTests.js';
import {
  apiLogin,
  apiRequest,
  ApiError,
  setAccessToken,
  getAccessToken,
  API_BASE_URL,
} from '../../src/services/apiClient.js';

describe('apiClient + MSW smoke', () => {
  beforeEach(() => {
    setAccessToken(null);
  });

  it('apiLogin returns the MSW-mocked SessionResponse and stores the access token', async () => {
    server.use(
      http.post(`*${API_BASE_URL}/auth/login`, async () => {
        return HttpResponse.json({
          accessToken: 'mock-access-token',
          user: {
            id: 'u1',
            email: 'alice@example.com',
            displayName: 'Alice',
            emailVerified: true,
          },
        });
      }),
    );

    const session = await apiLogin({ email: 'alice@example.com', password: 'pw' });
    expect(session.accessToken).toBe('mock-access-token');
    expect(session.user.email).toBe('alice@example.com');
    expect(getAccessToken()).toBe('mock-access-token');
  });
});

describe('apiClient — refresh-token retry path (Slice 3 / Security R6)', () => {
  beforeEach(() => {
    setAccessToken(null);
  });

  it('on 401 from a protected route, calls /auth/refresh and retries the original request', async () => {
    setAccessToken('stale-token');
    let refreshCalls = 0;
    let meCalls = 0;
    server.use(
      http.get(`*${API_BASE_URL}/auth/me`, () => {
        meCalls += 1;
        if (meCalls === 1) {
          return HttpResponse.json(
            { error: { code: 'EXPIRED', message: 'expired' } },
            { status: 401 },
          );
        }
        return HttpResponse.json({
          id: 'u1',
          email: 'alice@example.com',
          displayName: 'Alice',
          emailVerified: true,
        });
      }),
      http.post(`*${API_BASE_URL}/auth/refresh`, () => {
        refreshCalls += 1;
        return HttpResponse.json({
          accessToken: 'fresh-token',
          user: {
            id: 'u1',
            email: 'alice@example.com',
            displayName: 'Alice',
            emailVerified: true,
          },
        });
      }),
    );

    const user = await apiRequest<{ id: string }>('/auth/me');
    expect(refreshCalls).toBe(1);
    expect(meCalls).toBe(2);
    expect(user.id).toBe('u1');
    expect(getAccessToken()).toBe('fresh-token');
  });

  it('on 401 + failed refresh, clears the access token and rethrows the original ApiError', async () => {
    setAccessToken('stale-token');
    server.use(
      http.get(`*${API_BASE_URL}/auth/me`, () =>
        HttpResponse.json(
          { error: { code: 'EXPIRED', message: 'expired' } },
          { status: 401 },
        ),
      ),
      http.post(`*${API_BASE_URL}/auth/refresh`, () =>
        HttpResponse.json(
          { error: { code: 'NO_SESSION', message: 'no refresh cookie' } },
          { status: 401 },
        ),
      ),
    );

    await expect(apiRequest('/auth/me')).rejects.toBeInstanceOf(ApiError);
    expect(getAccessToken()).toBeNull();
  });

  it('ApiError carries status, code, message, and details from the server payload', async () => {
    server.use(
      http.post(`*${API_BASE_URL}/auth/login`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Bad email or password',
              details: { field: 'password' },
            },
          },
          { status: 400 },
        ),
      ),
    );

    try {
      await apiLogin({ email: 'a', password: 'b' });
      throw new Error('expected to throw');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const e = err as ApiError;
      expect(e.status).toBe(400);
      expect(e.code).toBe('INVALID_CREDENTIALS');
      expect(e.message).toBe('Bad email or password');
      expect(e.details).toEqual({ field: 'password' });
    }
  });
});
