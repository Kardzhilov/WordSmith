import rateLimit from 'express-rate-limit';
import { getEnv } from '../config/env.js';

const env = getEnv();

/** Stricter rate limit applied to all `/api/auth/*` routes. */
export const authRateLimit = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_AUTH_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many requests, slow down.' } },
});
