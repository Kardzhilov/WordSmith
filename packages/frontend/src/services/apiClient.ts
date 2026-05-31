/**
 * Lightweight HTTP client for the WordSmith REST API.
 *
 * Auth token lifecycle:
 *  - Access token is held in a module-scoped variable (memory only — XSS-safer
 *    than localStorage). The refresh token is kept by the browser as an httpOnly
 *    cookie set by the backend on `/api/auth/login` and rotated on `/api/auth/refresh`.
 *  - On a 401 response, the client transparently calls `/api/auth/refresh` once
 *    and retries the original request. All concurrent 401s share the same refresh
 *    promise.
 */

import type { ApiErrorBody, SessionResponse } from '@wordsmith/shared';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';
export const API_BASE_URL = API_BASE;

let accessToken: string | null = null;
let refreshPromise: Promise<SessionResponse | null> | null = null;
const sessionListeners = new Set<(session: SessionResponse | null) => void>();

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function onSessionChange(cb: (session: SessionResponse | null) => void): () => void {
  sessionListeners.add(cb);
  return () => sessionListeners.delete(cb);
}

function emitSession(session: SessionResponse | null) {
  sessionListeners.forEach((cb) => {
    try { cb(session); } catch { /* ignore listener errors */ }
  });
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal;
  /** When false, do not attach the bearer token (useful for /auth/refresh). */
  authed?: boolean;
  /** Form data for file uploads (overrides JSON body). */
  formData?: FormData;
}

async function tryRefresh(): Promise<SessionResponse | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = (await res.json()) as SessionResponse;
      accessToken = data.accessToken;
      emitSession(data);
      return data;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function rawRequest<T>(path: string, opts: RequestOptions): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.formData == null && opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (opts.authed !== false && accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    credentials: 'include',
    body: opts.formData ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    signal: opts.signal,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const json = text ? (JSON.parse(text) as unknown) : undefined;

  if (!res.ok) {
    const err = json as ApiErrorBody | undefined;
    throw new ApiError(
      res.status,
      err?.error?.code ?? 'UNKNOWN',
      err?.error?.message ?? `HTTP ${res.status}`,
      err?.error?.details,
    );
  }
  return json as T;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  try {
    return await rawRequest<T>(path, opts);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && opts.authed !== false && path !== '/auth/refresh') {
      const refreshed = await tryRefresh();
      if (refreshed) {
        return rawRequest<T>(path, opts);
      }
      // Still 401 — drop session
      accessToken = null;
      emitSession(null);
    }
    throw err;
  }
}

// ---- Auth helpers ---------------------------------------------------------

export async function apiRegister(body: { email: string; password: string; displayName: string }) {
  return apiRequest<{ id: string; email: string; message: string }>('/auth/register', {
    method: 'POST', body, authed: false,
  });
}

export async function apiVerifyEmail(token: string) {
  return apiRequest<{ ok: true }>('/auth/verify-email', {
    method: 'POST', body: { token }, authed: false,
  });
}

export async function apiLogin(body: { email: string; password: string }): Promise<SessionResponse> {
  const res = await apiRequest<SessionResponse>('/auth/login', {
    method: 'POST', body, authed: false,
  });
  accessToken = res.accessToken;
  emitSession(res);
  return res;
}

export async function apiLogout() {
  try {
    await apiRequest<{ ok: true }>('/auth/logout', { method: 'POST' });
  } finally {
    accessToken = null;
    emitSession(null);
  }
}

export async function apiForgotPassword(email: string) {
  return apiRequest<{ ok: true }>('/auth/forgot-password', {
    method: 'POST', body: { email }, authed: false,
  });
}

export async function apiResetPassword(token: string, password: string) {
  return apiRequest<{ ok: true }>('/auth/reset-password', {
    method: 'POST', body: { token, password }, authed: false,
  });
}

export async function apiMe() {
  return apiRequest<SessionResponse['user']>('/auth/me');
}

export async function apiDeleteAccount() {
  try {
    await apiRequest<{ ok: true }>('/auth/me', { method: 'DELETE' });
  } finally {
    accessToken = null;
    emitSession(null);
  }
}

export async function apiBootstrap(): Promise<SessionResponse | null> {
  return tryRefresh();
}
