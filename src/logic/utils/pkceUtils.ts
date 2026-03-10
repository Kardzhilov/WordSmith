import logger from '../../utils/logger';
/**
 * PKCE (Proof Key for Code Exchange) Utilities
 * 
 * Implements OAuth 2.0 PKCE flow for secure authorization in browser-only apps
 * Used for Google OAuth to obtain refresh tokens
 */

/**
 * Base64-URL encode a buffer (RFC 7636)
 */
function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const binary = String.fromCharCode(...bytes);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Simple SHA-256 hash - uses Web Crypto API with fallback for non-secure contexts
 */
async function sha256Hash(message: string): Promise<ArrayBuffer> {
  const msgBuffer = new TextEncoder().encode(message);
  
  // Try Web Crypto API first (secure context required)
  if (window.crypto?.subtle) {
    return await window.crypto.subtle.digest('SHA-256', msgBuffer);
  }
  
  // Fallback for non-secure contexts (development only)
  logger.warn('[PKCE] crypto.subtle unavailable - using fallback (development only). Use https:// or localhost in production.');
  
  // Simple non-cryptographic hash for development
  let hash = 0;
  for (let i = 0; i < message.length; i++) {
    const char = message.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  // Convert to 32-byte ArrayBuffer (simulating SHA-256)
  const buffer = new ArrayBuffer(32);
  const view = new DataView(buffer);
  for (let i = 0; i < 8; i++) {
    view.setUint32(i * 4, hash + i, false);
  }
  
  return buffer;
}

/**
 * Generate PKCE code verifier and challenge
 * 
 * @returns Object with code_verifier and code_challenge
 */
export async function generatePkceCodes(): Promise<{
  code_verifier: string;
  code_challenge: string;
}> {
  // Generate random 96-byte array for high entropy
  const verifierArray = new Uint8Array(96);
  window.crypto.getRandomValues(verifierArray);
  
  // Base64-URL encode the verifier
  const code_verifier = base64UrlEncode(verifierArray.buffer);
  
  // Create SHA-256 hash of verifier
  const digest = await sha256Hash(code_verifier);
  
  // Base64-URL encode the challenge
  const code_challenge = base64UrlEncode(digest);
  
  return { code_verifier, code_challenge };
}

/**
 * Generate random state for CSRF protection
 */
export function generateState(): string {
  return Math.random().toString(36).substring(2) + 
         Math.random().toString(36).substring(2);
}

/**
 * Store PKCE verifier and state in session storage (temporary)
 */
export function storePkceData(verifier: string, state: string): void {
  sessionStorage.setItem('pkce_verifier', verifier);
  sessionStorage.setItem('oauth_state', state);
}

/**
 * Retrieve and clear PKCE data from session storage
 */
export function retrievePkceData(): {
  verifier: string | null;
  state: string | null;
} {
  const verifier = sessionStorage.getItem('pkce_verifier');
  const state = sessionStorage.getItem('oauth_state');
  
  // Clear after retrieval (one-time use)
  sessionStorage.removeItem('pkce_verifier');
  sessionStorage.removeItem('oauth_state');
  
  return { verifier, state };
}

/**
 * Build Google OAuth authorization URL with PKCE
 */
export function buildAuthorizationUrl(
  clientId: string,
  redirectUri: string,
  scope: string,
  codeChallenge: string,
  state: string
): string {
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scope);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('access_type', 'offline'); // Request refresh token
  authUrl.searchParams.set('prompt', 'consent'); // Force consent to get refresh token
  
  return authUrl.toString();
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeCodeForTokens(
  clientId: string,
  clientSecret: string,
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'authorization_code',
      code: code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Token exchange failed: ${error.error_description || error.error}`);
  }
  
  return await response.json();
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(
  clientId: string,
  clientSecret: string,
  refreshToken: string
): Promise<{
  access_token: string;
  expires_in: number;
  token_type: string;
  scope?: string;
  refresh_token?: string; // Google may rotate refresh tokens
}> {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    })
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Token refresh failed: ${error.error_description || error.error}`);
  }
  
  return await response.json();
}

/**
 * Revoke a token (access or refresh)
 */
export async function revokeToken(token: string): Promise<void> {
  await fetch('https://oauth2.googleapis.com/revoke', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      token: token
    })
  });
}
