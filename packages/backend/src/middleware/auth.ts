import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { getEnv } from '../config/env.js';
import { UnauthorizedError, ForbiddenError } from '../lib/errors.js';
import type { StorageBackend } from '@wordsmith/shared';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  storageBackend: StorageBackend;
  emailVerified: boolean;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AccessTokenClaims;
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing bearer token'));
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const decoded = jwt.verify(token, getEnv().JWT_ACCESS_SECRET) as AccessTokenClaims;
    req.user = decoded;
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token'));
  }
};

export const requireVerified: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new UnauthorizedError());
  if (!req.user.emailVerified) {
    return next(new ForbiddenError('Email verification required'));
  }
  next();
};
