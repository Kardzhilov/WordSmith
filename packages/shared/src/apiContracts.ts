/**
 * API contract types shared between the backend and frontend.
 * Grow this file as new endpoints land. Keep it free of runtime imports
 * so it remains tree-shakeable in browser bundles.
 */

export type StorageBackend = 'DRIVE' | 'API';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  storageBackend: StorageBackend;
  hasGoogleLink?: boolean;
  migratedAt?: string | null;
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

export interface GoogleLoginRequest {
  code: string;
  redirectUri: string;
  codeVerifier?: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface MigrationResultResponse {
  status: 'COMPLETE';
  characters: number;
  monsters: number;
  parties: number;
  preferences: boolean;
  combat: boolean;
}
