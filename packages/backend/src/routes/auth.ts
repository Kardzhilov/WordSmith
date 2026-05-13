import { Router, type Request } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import {
  REFRESH_COOKIE_NAME,
  deleteAccount,
  loginWithGoogle,
  loginWithPassword,
  logoutSession,
  refreshSession,
  registerUser,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  setPassword,
  verifyEmail,
} from '../services/authService.js';
import { prisma } from '../lib/prisma.js';

const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(200);

const emailSchema = z.string().email().max(254);

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().min(1).max(80),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

const googleSchema = z.object({
  code: z.string().min(1),
  redirectUri: z.string().url(),
  codeVerifier: z.string().min(1).optional(),
});

function ctxFrom(req: Request) {
  return {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  };
}

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const result = await registerUser(body);
    res.status(202).json({
      id: result.id,
      email: result.email,
      message: 'Account created. Check your email to verify.',
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = z.object({ token: z.string().min(1) }).parse(req.body);
    await verifyEmail(token);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/resend-verification', async (req, res, next) => {
  try {
    const { email } = z.object({ email: emailSchema }).parse(req.body);
    await resendVerification(email);
    res.status(202).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = await loginWithPassword(res, body, ctxFrom(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/google', async (req, res, next) => {
  try {
    const body = googleSchema.parse(req.body);
    const result = await loginWithGoogle(res, body, ctxFrom(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const cookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await refreshSession(res, cookie, ctxFrom(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    const cookie = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await logoutSession(res, cookie);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = z.object({ email: emailSchema }).parse(req.body);
    await requestPasswordReset(email);
    res.status(202).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = z
      .object({ token: z.string().min(1), password: passwordSchema })
      .parse(req.body);
    await resetPassword(token, password);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/set-password', requireAuth, async (req, res, next) => {
  try {
    const { password } = z.object({ password: passwordSchema }).parse(req.body);
    await setPassword(req.user!.sub, password);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        id: true, email: true, displayName: true, emailVerifiedAt: true,
        storageBackend: true, googleId: true, migratedAt: true,
      },
    });
    if (!user) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      emailVerified: !!user.emailVerifiedAt,
      storageBackend: user.storageBackend,
      hasGoogleLink: !!user.googleId,
      migratedAt: user.migratedAt,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/me', requireAuth, async (req, res, next) => {
  try {
    await deleteAccount(res, req.user!.sub);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
