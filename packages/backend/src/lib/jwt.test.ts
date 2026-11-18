import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import {
  signAccessToken,
  generateRefreshToken,
  restoreRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateOpaqueToken,
} from './jwt.js';
import type { AccessTokenClaims } from '../middleware/auth.js';

const claims: AccessTokenClaims = {
  sub: 'user-1',
  email: 'alice@example.com',
  emailVerified: true,
};

describe('signAccessToken', () => {
  it('returns a verifiable JWT carrying the claims', () => {
    const token = signAccessToken(claims);
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as AccessTokenClaims;
    expect(decoded.sub).toBe(claims.sub);
    expect(decoded.email).toBe(claims.email);
    expect(decoded.emailVerified).toBe(true);
  });

  it('uses HS256', () => {
    const token = signAccessToken(claims);
    const decoded = jwt.decode(token, { complete: true });
    expect(decoded?.header.alg).toBe('HS256');
  });

  it('produces a different token when claims differ', () => {
    const a = signAccessToken(claims);
    const b = signAccessToken({ ...claims, sub: 'user-2' });
    expect(a).not.toBe(b);
  });
});

describe('generateRefreshToken', () => {
  it('returns { token, jti, expiresAt } with a future expiry', () => {
    const r = generateRefreshToken('user-1');
    expect(r.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(r.jti).toMatch(/^[0-9a-f-]{36}$/);
    expect(r.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('produces a unique jti on each call', () => {
    const a = generateRefreshToken('user-1');
    const b = generateRefreshToken('user-1');
    expect(a.jti).not.toBe(b.jti);
  });

  it('token decodes to { sub, jti }', () => {
    const r = generateRefreshToken('user-42');
    const payload = jwt.verify(
      r.token,
      process.env.JWT_REFRESH_SECRET!,
    ) as { sub: string; jti: string };
    expect(payload.sub).toBe('user-42');
    expect(payload.jti).toBe(r.jti);
  });

  it('reconstructs the exact refresh token from persisted metadata', () => {
    const issued = generateRefreshToken('user-1');
    const restored = restoreRefreshToken({
      id: issued.jti,
      userId: 'user-1',
      issuedAt: new Date(issued.issuedAt.toISOString()),
      expiresAt: new Date(issued.expiresAt.toISOString()),
    });
    expect(restored === issued.token).toBe(true);
  });
});

describe('verifyRefreshToken', () => {
  it('decodes a previously-signed refresh token', () => {
    const r = generateRefreshToken('user-1');
    const payload = verifyRefreshToken(r.token);
    expect(payload.sub).toBe('user-1');
    expect(payload.jti).toBe(r.jti);
  });

  it('throws on a tampered token', () => {
    const r = generateRefreshToken('user-1');
    expect(() => verifyRefreshToken(`${r.token}x`)).toThrow();
  });

  it('throws on an access token (wrong secret)', () => {
    const access = signAccessToken(claims);
    expect(() => verifyRefreshToken(access)).toThrow();
  });
});

describe('hashToken', () => {
  it('produces a deterministic sha256 hex digest', () => {
    const a = hashToken('abc');
    const b = hashToken('abc');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('produces a different digest for different inputs', () => {
    expect(hashToken('abc')).not.toBe(hashToken('abcd'));
  });
});

describe('generateOpaqueToken', () => {
  it('produces a base64url token with no padding by default', () => {
    const token = generateOpaqueToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('produces a different token each call', () => {
    expect(generateOpaqueToken()).not.toBe(generateOpaqueToken());
  });

  it('respects the byte-count argument (smaller bytes → shorter token)', () => {
    const short = generateOpaqueToken(8);
    const long = generateOpaqueToken(64);
    expect(long.length).toBeGreaterThan(short.length);
  });
});
