import type { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  generateOpaqueToken,
  generateRefreshToken,
  hashToken,
  signAccessToken,
  verifyRefreshToken,
} from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from './emailService.js';
import { getEnv } from '../config/env.js';
import {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
} from '../lib/errors.js';
import type { AccessTokenClaims } from '../middleware/auth.js';
import type { StorageBackend } from '@wordsmith/shared';

const REFRESH_COOKIE = 'wordsmith_refresh';
const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

interface UserRecord {
  id: string;
  email: string;
  displayName: string;
  emailVerifiedAt: Date | null;
  storageBackend: string;
}

const normalizeStorageBackend = (_value: unknown): StorageBackend => 'API';

function toClaims(user: UserRecord): AccessTokenClaims {
  return {
    sub: user.id,
    email: user.email,
    storageBackend: normalizeStorageBackend(user.storageBackend),
    emailVerified: !!user.emailVerifiedAt,
  };
}

function setRefreshCookie(res: Response, token: string, expiresAt: Date) {
  const env = getEnv();
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN,
    expires: expiresAt,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res: Response) {
  const env = getEnv();
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    domain: env.COOKIE_DOMAIN,
    path: '/api/auth',
  });
}

async function issueSession(res: Response, user: UserRecord, ctx: { ip?: string; userAgent?: string }) {
  const refresh = generateRefreshToken(user.id);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refresh.token),
      expiresAt: refresh.expiresAt,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    },
  });
  setRefreshCookie(res, refresh.token, refresh.expiresAt);
  const accessToken = signAccessToken(toClaims(user));
  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      emailVerified: !!user.emailVerifiedAt,
      storageBackend: normalizeStorageBackend(user.storageBackend),
    },
  };
}

export async function registerUser(args: {
  email: string;
  password: string;
  displayName: string;
}) {
  const email = args.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ConflictError('An account with this email already exists');

  const passwordHash = await hashPassword(args.password);
  const autoVerify = getEnv().AUTO_VERIFY_EMAIL;
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName: args.displayName.trim(),
      storageBackend: 'API',
      emailVerifiedAt: autoVerify ? new Date() : null,
    },
  });

  if (!autoVerify) {
    await issueVerificationEmail(user.id, user.email, user.displayName);
  }
  return { id: user.id, email: user.email };
}

async function issueVerificationEmail(userId: string, email: string, displayName: string) {
  const token = generateOpaqueToken();
  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });
  await sendVerificationEmail(email, token, displayName);
}

export async function resendVerification(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user || user.emailVerifiedAt) return;
  await issueVerificationEmail(user.id, user.email, user.displayName);
}

export async function verifyEmail(token: string) {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new BadRequestError('Verification link is invalid or expired');
  }
  await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date() },
    }),
  ]);
}

// In-memory failed-login tracker (F#26). Acceptable per-process state because the
// upstream rate limiter already caps IP+email abuse and the lockout windows are short.
const FAILED_LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15-minute window
const FAILED_LOGIN_THRESHOLD = 8;
const FAILED_LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const failedLoginMap = new Map<string, { count: number; firstFailureAt: number; lockedUntil: number }>();

function getLockState(email: string) {
  const now = Date.now();
  const entry = failedLoginMap.get(email);
  if (!entry) return null;
  if (entry.lockedUntil > now) return entry;
  if (now - entry.firstFailureAt > FAILED_LOGIN_WINDOW_MS) {
    failedLoginMap.delete(email);
    return null;
  }
  return entry;
}

function recordLoginFailure(email: string) {
  const now = Date.now();
  const entry = failedLoginMap.get(email);
  if (!entry || now - entry.firstFailureAt > FAILED_LOGIN_WINDOW_MS) {
    failedLoginMap.set(email, { count: 1, firstFailureAt: now, lockedUntil: 0 });
    return;
  }
  entry.count += 1;
  if (entry.count >= FAILED_LOGIN_THRESHOLD) {
    entry.lockedUntil = now + FAILED_LOGIN_LOCKOUT_MS;
  }
}

function clearLoginFailures(email: string) {
  failedLoginMap.delete(email);
}

export async function loginWithPassword(
  res: Response,
  args: { email: string; password: string },
  ctx: { ip?: string; userAgent?: string },
) {
  const email = args.email.toLowerCase().trim();
  const lock = getLockState(email);
  if (lock && lock.lockedUntil > Date.now()) {
    const minutes = Math.ceil((lock.lockedUntil - Date.now()) / 60000);
    throw new UnauthorizedError(
      `Account temporarily locked due to repeated failed sign-in attempts. Try again in ~${minutes} minute(s).`,
    );
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    recordLoginFailure(email);
    throw new UnauthorizedError('Invalid email or password');
  }
  const ok = await verifyPassword(args.password, user.passwordHash);
  if (!ok) {
    recordLoginFailure(email);
    throw new UnauthorizedError('Invalid email or password');
  }
  if (!user.emailVerifiedAt) {
    throw new UnauthorizedError('Please verify your email before signing in');
  }
  clearLoginFailures(email);
  return issueSession(res, user, ctx);
}

export async function refreshSession(
  res: Response,
  cookieToken: string | undefined,
  ctx: { ip?: string; userAgent?: string },
) {
  if (!cookieToken) throw new UnauthorizedError('Missing refresh token');
  let payload;
  try {
    payload = verifyRefreshToken(cookieToken);
  } catch {
    throw new UnauthorizedError('Invalid refresh token');
  }
  const tokenHash = hashToken(cookieToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.userId !== payload.sub || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token is no longer valid');
  }
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new UnauthorizedError();

  // Rotate
  const fresh = generateRefreshToken(user.id);
  const newRecord = await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(fresh.token),
      expiresAt: fresh.expiresAt,
      ip: ctx.ip,
      userAgent: ctx.userAgent,
    },
  });
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date(), replacedById: newRecord.id },
  });
  setRefreshCookie(res, fresh.token, fresh.expiresAt);
  return {
    accessToken: signAccessToken(toClaims(user)),
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      emailVerified: !!user.emailVerifiedAt,
      storageBackend: normalizeStorageBackend(user.storageBackend),
    },
  };
}

export async function logoutSession(res: Response, cookieToken: string | undefined) {
  if (cookieToken) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(cookieToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  clearRefreshCookie(res);
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
  if (!user) return; // do not reveal
  const token = generateOpaqueToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });
  await sendPasswordResetEmail(user.email, token, user.displayName);
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new BadRequestError('Reset link is invalid or expired');
  }
  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, emailVerifiedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function setPassword(userId: string, newPassword: string) {
  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
}

/**
 * Permanently delete a user account and all owned data.
 *
 * Most relations on `User` use `onDelete: Cascade`, but `Party.createdBy`
 * does not. We delete parties created by the user first (which cascades to
 * members, quests, loot, campaigns, GM observers within those parties),
 * then delete the user (which cascades all remaining owned rows). Also
 * clears the refresh cookie on the response.
 */
export async function deleteAccount(res: Response, userId: string) {
  await prisma.$transaction([
    prisma.party.deleteMany({ where: { createdById: userId } }),
    prisma.user.delete({ where: { id: userId } }),
  ]);
  clearRefreshCookie(res);
}

export const REFRESH_COOKIE_NAME = REFRESH_COOKIE;
