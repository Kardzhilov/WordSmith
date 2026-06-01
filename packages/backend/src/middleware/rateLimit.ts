import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import type { Request } from 'express';
import { getEnv } from '../config/env.js';

const env = getEnv();

/** Global rate limit applied to all API routes. */
export const globalRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_GLOBAL_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => ipKeyGenerator(req.ip ?? '127.0.0.1'),
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down.' } },
});

/** Stricter rate limit applied to all `/api/auth/*` routes. */
export const authRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Use IP + email/username so users on the same network are tracked independently
  keyGenerator: (req: Request) => {
    const identifier = req.body?.email || req.body?.username || '';
    return `${ipKeyGenerator(req.ip ?? '127.0.0.1')}:${identifier}`;
  },
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down.' } },
});

/**
 * Per-action cooldown for forgot-password requests.
 * Caps both raw IP and IP+email so attackers can't enumerate accounts or spam users.
 */
export const forgotPasswordRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const identifier = (req.body?.email as string | undefined)?.toLowerCase() ?? '';
    return `${ipKeyGenerator(req.ip ?? '127.0.0.1')}:fp:${identifier}`;
  },
  message: { error: { code: 'RATE_LIMITED', message: 'Too many password reset attempts. Try again later.' } },
});

/** Per-action cooldown for resend-verification emails. */
export const resendVerificationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const identifier = (req.body?.email as string | undefined)?.toLowerCase() ?? '';
    return `${ipKeyGenerator(req.ip ?? '127.0.0.1')}:rv:${identifier}`;
  },
  message: { error: { code: 'RATE_LIMITED', message: 'Too many verification email requests. Try again later.' } },
});
