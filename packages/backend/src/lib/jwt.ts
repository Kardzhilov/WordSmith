import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomBytes, randomUUID, createHash } from 'crypto';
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

interface RefreshTokenMetadata {
  id: string;
  userId: string;
  issuedAt: Date;
  expiresAt: Date;
}

export function restoreRefreshToken(record: RefreshTokenMetadata): string {
  return jwt.sign({
    sub: record.userId,
    jti: record.id,
    v: 1,
    iat: record.issuedAt.getTime() / 1000,
    exp: record.expiresAt.getTime() / 1000,
  }, getEnv().JWT_REFRESH_SECRET, { algorithm: 'HS256' });
}

export function generateRefreshToken(userId: string) {
  const env = getEnv();
  const jti = randomUUID();
  const issuedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  const expiresAt = new Date(issuedAt.getTime() + env.JWT_REFRESH_TTL_SECONDS * 1000);
  const token = restoreRefreshToken({ id: jti, userId, issuedAt, expiresAt });
  return { token, jti, issuedAt, expiresAt };
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  return jwt.verify(token, getEnv().JWT_REFRESH_SECRET) as RefreshTokenPayload;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}
