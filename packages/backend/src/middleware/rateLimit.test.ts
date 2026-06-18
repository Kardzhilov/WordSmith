import { describe, it, expect } from 'vitest';
import {
  globalRateLimit,
  authRateLimit,
  forgotPasswordRateLimit,
  resendVerificationRateLimit,
} from './rateLimit.js';

describe('rate limit middleware exports', () => {
  it.each([
    ['globalRateLimit', globalRateLimit],
    ['authRateLimit', authRateLimit],
    ['forgotPasswordRateLimit', forgotPasswordRateLimit],
    ['resendVerificationRateLimit', resendVerificationRateLimit],
  ])('%s is a callable middleware', (_name, mw) => {
    expect(typeof mw).toBe('function');
    // express-rate-limit middlewares expose a `resetKey` helper.
    expect(typeof (mw as unknown as { resetKey?: unknown }).resetKey).toBe('function');
  });
});
