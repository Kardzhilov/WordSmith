

const isProduction = (): boolean => {
  return window.location.protocol === 'https:';
};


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
    secure = isProduction(),
    sameSite = 'lax',
    httpOnly = false,
  } = options;

  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
  const expires = `expires=${date.toUTCString()}`;

  let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; ${expires}; path=${path}`;

  if (domain) {
    cookieString += `; domain=${domain}`;
  }

  if (secure && isProduction()) {
    cookieString += '; secure';
  }

  if (httpOnly) {
    cookieString += '; httpOnly';
  }

  const effectiveSameSite = (!isProduction() && sameSite === 'none') ? 'lax' : sameSite;
  cookieString += `; sameSite=${effectiveSameSite}`;

  document.cookie = cookieString;
};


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


export const removeCookie = (name: string, path = '/'): void => {
  setCookie(name, '', {
    days: -1, // Expire immediately
    path,
  });
};


export const hasAcceptedCookies = (): boolean => {
  return getCookie('wordsmith_cookie_consent') === 'accepted';
};


export const setCookieConsent = (accepted: boolean): void => {
  if (accepted) {
    setCookie('wordsmith_cookie_consent', 'accepted', { days: 365 });
  } else {
    removeCookie('wordsmith_cookie_consent');
  }
};