import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomBytes, createHash } from 'crypto';
import { getEnv } from '../config/env.js';
import type { AccessTokenClaims } from '../middleware/auth.js';

export function signAccessToken(claims: AccessTokenClaims): string {
  const env = getEnv();
  const opts: SignOptions = { expiresIn: env.JWT_ACCESS_TTL_SECONDS, algorithm: 'HS256' };
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, opts);
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
}

export function generateRefreshToken(userId: string): { token: string; jti: string; expiresAt: Date } {
  const env = getEnv();
  const jti = randomBytes(16).toString('hex');
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000);
  const token = jwt.sign({ sub: userId, jti } satisfies RefreshTokenPayload, env.JWT_REFRESH_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_REFRESH_TTL_SECONDS,
  });
  return { token, jti, expiresAt };
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, getEnv().JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

/** Hash a token (for DB storage) so we never persist a verifier we couldn't reissue. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Create a URL-safe random opaque token for email links. */
export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}
