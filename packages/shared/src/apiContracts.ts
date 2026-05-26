/**
 * API contract types shared between the backend and frontend.
 * Grow this file as new endpoints land. Keep it free of runtime imports
 * so it remains tree-shakeable in browser bundles.
 */

export type StorageBackend = 'API';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  storageBackend: StorageBackend;
}

export interface SessionResponse {
  accessToken: string;
  user: AuthUser;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}
