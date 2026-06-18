import { describe, it, expect, beforeEach } from 'vitest';
import {
  setCookie,
  getCookie,
  removeCookie,
  hasAcceptedCookies,
  setCookieConsent,
} from './cookieUtils';

beforeEach(() => {
  // Wipe document.cookie between tests (jsdom retains cookies across tests).
  document.cookie.split(';').forEach((c) => {
    const eq = c.indexOf('=');
    const name = eq > -1 ? c.substr(0, eq).trim() : c.trim();
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  });
});

describe('setCookie / getCookie', () => {
  it('round-trips a plain value', () => {
    setCookie('greeting', 'hello world', { days: 1 });
    expect(getCookie('greeting')).toBe('hello world');
  });

  it('encodes and decodes special characters', () => {
    setCookie('special', 'a=b; c&d', { days: 1 });
    expect(getCookie('special')).toBe('a=b; c&d');
  });

  it('returns null for unknown cookies', () => {
    expect(getCookie('does-not-exist')).toBeNull();
  });
});

describe('removeCookie', () => {
  it('deletes a previously-set cookie', () => {
    setCookie('temp', 'x', { days: 1 });
    expect(getCookie('temp')).toBe('x');
    removeCookie('temp');
    expect(getCookie('temp')).toBeNull();
  });
});

describe('hasAcceptedCookies + setCookieConsent', () => {
  it('starts false, becomes true after accept, false after decline', () => {
    expect(hasAcceptedCookies()).toBe(false);
    setCookieConsent(true);
    expect(hasAcceptedCookies()).toBe(true);
    setCookieConsent(false);
    expect(hasAcceptedCookies()).toBe(false);
  });
});
