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