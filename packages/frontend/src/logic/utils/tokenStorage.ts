import logger from '../../utils/logger';
/**
 * Token Storage Utilities
 * 
 * Manages OAuth tokens in localStorage for persistence across sessions
 * Handles access tokens, refresh tokens, and expiration tracking
 */

const ACCESS_TOKEN_KEY = 'wordsmith_access_token';
const REFRESH_TOKEN_KEY = 'wordsmith_refresh_token';
const TOKEN_EXPIRY_KEY = 'wordsmith_token_expiry';
const USER_EMAIL_KEY = 'wordsmith_user_email';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix timestamp in milliseconds
}

/**
 * Store OAuth tokens in localStorage
 */
export function storeTokens(
  accessToken: string,
  refreshToken: string,
  expiresIn: number // seconds
): void {
  const expiresAt = Date.now() + (expiresIn * 1000);
  
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  localStorage.setItem(TOKEN_EXPIRY_KEY, expiresAt.toString());
  
  logger.debug('[TokenStorage] Tokens stored. Expires in', expiresIn, 'seconds');
}

/**
 * Update access token and expiry (after refresh)
 */
export function updateAccessToken(
  accessToken: string,
  expiresIn: number,
  newRefreshToken?: string // Google may rotate refresh tokens
): void {
  const expiresAt = Date.now() + (expiresIn * 1000);
  
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(TOKEN_EXPIRY_KEY, expiresAt.toString());
  
  if (newRefreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
    logger.debug('[TokenStorage] Refresh token rotated');
  }
  
  logger.debug('[TokenStorage] Access token updated. Expires in', expiresIn, 'seconds');
}

/**
 * Get stored tokens
 */
export function getStoredTokens(): StoredTokens | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY);
  
  if (!accessToken || !refreshToken || !expiryStr) {
    return null;
  }
  
  return {
    accessToken,
    refreshToken,
    expiresAt: parseInt(expiryStr, 10)
  };
}

/**
 * Get access token (null if expired or not present)
 */
export function getAccessToken(): string | null {
  const tokens = getStoredTokens();
  
  if (!tokens) {
    return null;
  }
  
  // Check if token is expired
  if (Date.now() >= tokens.expiresAt) {
    logger.debug('[TokenStorage] Access token expired');
    return null;
  }
  
  return tokens.accessToken;
}

/**
 * Get refresh token
 */
export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

/**
 * Check if access token is expired or will expire soon
 * @param bufferSeconds - Consider expired if within this many seconds of expiry (default 60)
 */
export function isTokenExpired(bufferSeconds: number = 60): boolean {
  const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY);
  
  if (!expiryStr) {
    return true;
  }
  
  const expiresAt = parseInt(expiryStr, 10);
  const bufferMs = bufferSeconds * 1000;
  
  return Date.now() >= (expiresAt - bufferMs);
}

/**
 * Get time until token expires (in seconds)
 */
export function getTimeUntilExpiry(): number {
  const expiryStr = localStorage.getItem(TOKEN_EXPIRY_KEY);
  
  if (!expiryStr) {
    return 0;
  }
  
  const expiresAt = parseInt(expiryStr, 10);
  const secondsRemaining = Math.floor((expiresAt - Date.now()) / 1000);
  
  return Math.max(0, secondsRemaining);
}

/**
 * Clear all stored tokens (logout)
 */
export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
  logger.debug('[TokenStorage] All tokens cleared');
}

/**
 * Store user email
 */
export function storeUserEmail(email: string): void {
  localStorage.setItem(USER_EMAIL_KEY, email);
}

/**
 * Get stored user email
 */
export function getUserEmail(): string | null {
  return localStorage.getItem(USER_EMAIL_KEY);
}

/**
 * Clear user email
 */
export function clearUserEmail(): void {
  localStorage.removeItem(USER_EMAIL_KEY);
}

/**
 * Check if user has valid tokens (for session validity check)
 */
export function hasValidSession(): boolean {
  const tokens = getStoredTokens();
  
  if (!tokens) {
    return false;
  }
  
  // Has both tokens and access token not expired (or refresh available)
  return !!tokens.accessToken && !!tokens.refreshToken;
}
