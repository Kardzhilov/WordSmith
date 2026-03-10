import logger from './logger';
/**
 * Utility functions for cookie management
 */

// Helper to check if we're in a production environment (HTTPS)
const isProduction = (): boolean => {
  return window.location.protocol === 'https:';
};

/**
 * Set a cookie with the given name, value and options
 */
export const setCookie = (
  name: string,
  value: string,
  options: {
    days?: number;
    path?: string;
    domain?: string;
    secure?: boolean;
    sameSite?: 'strict' | 'lax' | 'none';
    httpOnly?: boolean;
  } = {}
): void => {
  const {
    days = 30,
    path = '/',
    domain,
    // Only set secure flag in production (HTTPS)
    secure = isProduction(),
    sameSite = 'lax',
    httpOnly = false,
  } = options;

  // Calculate expiration date
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  const expires = `expires=${date.toUTCString()}`;

  // Build cookie string
  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ${expires}; path=${path}`;
  
  if (domain) {
    cookieString += `; domain=${domain}`;
  }
  
  // Only add secure flag if we're in production or it was explicitly requested
  if (secure && isProduction()) {
    cookieString += '; secure';
  }
  
  if (httpOnly) {
    cookieString += '; httpOnly';
  }
  
  // Adjust sameSite based on environment
  // In development with http, we should avoid 'none' which requires secure
  const effectiveSameSite = (!isProduction() && sameSite === 'none') ? 'lax' : sameSite;
  cookieString += `; sameSite=${effectiveSameSite}`;

  // Set the cookie
  document.cookie = cookieString;
};

/**
 * Get a cookie value by name
 */
export const getCookie = (name: string): string | null => {
  const nameEQ = `${encodeURIComponent(name)}=`;
  const cookies = document.cookie.split(';');
  
  for (let i = 0; i < cookies.length; i++) {
    let cookie = cookies[i];
    while (cookie.charAt(0) === ' ') {
      cookie = cookie.substring(1, cookie.length);
    }
    if (cookie.indexOf(nameEQ) === 0) {
      return decodeURIComponent(cookie.substring(nameEQ.length, cookie.length));
    }
  }
  
  return null;
};

/**
 * Remove a cookie by name
 */
export const removeCookie = (name: string, path = '/'): void => {
  setCookie(name, '', {
    days: -1, // Expire immediately
    path,
  });
};

/**
 * Check if the user has accepted cookies
 */
export const hasAcceptedCookies = (): boolean => {
  return getCookie('wordsmith_cookie_consent') === 'accepted';
};

/**
 * Set cookie consent
 */
export const setCookieConsent = (accepted: boolean): void => {
  if (accepted) {
    setCookie('wordsmith_cookie_consent', 'accepted', { days: 365 });
  } else {
    removeCookie('wordsmith_cookie_consent');
  }
};

/**
 * Auth-related constants
 */
export const AUTH_COOKIE = 'wordsmith_auth';
export const USER_EMAIL_COOKIE = 'wordsmith_user_email';
export const AUTH_EXPIRY_COOKIE = 'wordsmith_auth_expiry';
export const ACCESS_TOKEN_COOKIE = 'wordsmith_access_token';
export const REFRESH_TOKEN_COOKIE = 'wordsmith_refresh_token';

/**
 * Store user session data from Google OAuth response
 */
export const storeUserSession = (googleResponse: Record<string, unknown> & { email?: string; profileObj?: { email?: string }; access_token?: string; accessToken?: string; refresh_token?: string; refreshToken?: string; expires_in?: number }): void => {
  if (!googleResponse) return;
  
  // Extract essential data
  const email = googleResponse.email || googleResponse.profileObj?.email;
  const accessToken = googleResponse.access_token || googleResponse.accessToken;
  const refreshToken = googleResponse.refresh_token || googleResponse.refreshToken;
  const expiresIn = googleResponse.expires_in || 3600; // Default to 1 hour
  const expiryTime = new Date().getTime() + (expiresIn * 1000);
  
  if (!email || !accessToken) {
    logger.error('Missing required auth data', { email, accessToken });
    return;
  }
  
  // Store in cookies
  setCookie(AUTH_COOKIE, 'true', { days: 30 });
  setCookie(USER_EMAIL_COOKIE, email, { days: 30 });
  setCookie(AUTH_EXPIRY_COOKIE, expiryTime.toString(), { days: 30 });
  setCookie(ACCESS_TOKEN_COOKIE, accessToken, { days: 30 });
  
  if (refreshToken) {
    setCookie(REFRESH_TOKEN_COOKIE, refreshToken, { days: 30 });
  }
  
  // Also store in localStorage as backup
  try {
    localStorage.setItem(AUTH_COOKIE, 'true');
    localStorage.setItem(USER_EMAIL_COOKIE, email);
    localStorage.setItem(AUTH_EXPIRY_COOKIE, expiryTime.toString());
    localStorage.setItem(ACCESS_TOKEN_COOKIE, accessToken);
    localStorage.setItem('google_auth_state', 'true');
    
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_COOKIE, refreshToken);
    }
  } catch (error) {
    logger.warn('Failed to store auth data in localStorage', error);
  }
};

/**
 * Check if user has a valid session and prepare for restoration
 */
export const checkSessionValidity = (): {
  valid: boolean;
  accessToken?: string;
  email?: string;
  expired?: boolean;
  refreshToken?: string;
} => {
  // Try to get auth data from cookies first, then localStorage
  const accessToken = getCookie(ACCESS_TOKEN_COOKIE) || localStorage.getItem(ACCESS_TOKEN_COOKIE) || undefined;
  const expiryTimeStr = getCookie(AUTH_EXPIRY_COOKIE) || localStorage.getItem(AUTH_EXPIRY_COOKIE) || undefined;
  const email = getCookie(USER_EMAIL_COOKIE) || localStorage.getItem(USER_EMAIL_COOKIE) || undefined;
  const refreshToken = getCookie(REFRESH_TOKEN_COOKIE) || localStorage.getItem(REFRESH_TOKEN_COOKIE) || undefined;
  
  // If no token or email, user is not logged in
  if (!accessToken || !email) {
    return { valid: false };
  }
  
  // Check if token is expired
  if (expiryTimeStr) {
    const expiryTime = parseInt(expiryTimeStr);
    const now = new Date().getTime();
    
    if (now >= expiryTime) {
      // Token expired, return info for refresh attempt
      return { 
        valid: false, 
        expired: true,
        email,
        refreshToken,
        accessToken
      };
    }
  }
  
  // Valid session
  return {
    valid: true,
    accessToken,
    email: email.includes('%40') ? decodeURIComponent(email) : email
  };
};

/**
 * Clear all authentication data
 */
export const clearAuthData = (): void => {
  // Clear cookies
  removeCookie(AUTH_COOKIE);
  removeCookie(USER_EMAIL_COOKIE);
  removeCookie(AUTH_EXPIRY_COOKIE);
  removeCookie(ACCESS_TOKEN_COOKIE);
  removeCookie(REFRESH_TOKEN_COOKIE);
  
  // Clear localStorage
  try {
    localStorage.removeItem(AUTH_COOKIE);
    localStorage.removeItem(USER_EMAIL_COOKIE);
    localStorage.removeItem(AUTH_EXPIRY_COOKIE);
    localStorage.removeItem(ACCESS_TOKEN_COOKIE);
    localStorage.removeItem(REFRESH_TOKEN_COOKIE);
    localStorage.removeItem('google_auth_state');
    localStorage.removeItem('token_expiry');
  } catch (error) {
    logger.warn('Failed to clear localStorage auth data', error);
  }
}; 