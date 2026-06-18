import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requireAuth, requireVerified } from './auth.js';
import { errorHandler } from './errorHandler.js';
import { signAccessToken } from '../lib/jwt.js';

function makeApp(...handlers: express.RequestHandler[]) {
  const app = express();
  app.use(express.json());
  app.get('/protected', ...handlers, (req, res) => {
    res.json({ user: req.user });
  });
  app.use(errorHandler);
  return app;
}

describe('requireAuth', () => {
  it('rejects when no Authorization header is present', async () => {
    const res = await request(makeApp(requireAuth)).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toMatch(/Missing bearer token/);
  });

  it('rejects when the scheme is not Bearer', async () => {
    const res = await request(makeApp(requireAuth))
      .get('/protected')
      .set('Authorization', 'Basic abc');
    expect(res.status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const res = await request(makeApp(requireAuth))
      .get('/protected')
      .set('Authorization', 'Bearer not-a-real-jwt');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toMatch(/Invalid or expired/);
  });

  it('accepts a valid token and exposes claims on req.user', async () => {
    const token = signAccessToken({
      sub: 'u1',
      email: 'a@b.com',
      emailVerified: true,
    });
    const res = await request(makeApp(requireAuth))
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({
      sub: 'u1',
      email: 'a@b.com',
      emailVerified: true,
    });
  });
});

describe('requireVerified', () => {
  it('rejects with 401 when req.user is missing', async () => {
    const res = await request(makeApp(requireVerified)).get('/protected');
    expect(res.status).toBe(401);
  });

  it('rejects with 403 when the user is unverified', async () => {
    const token = signAccessToken({
      sub: 'u1',
      email: 'a@b.com',
      emailVerified: false,
    });
    const res = await request(makeApp(requireAuth, requireVerified))
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('lets a verified user through', async () => {
    const token = signAccessToken({
      sub: 'u1',
      email: 'a@b.com',
      emailVerified: true,
    });
    const res = await request(makeApp(requireAuth, requireVerified))
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  // Silence vitest unused import warning for vi.
  it('vi imported for future spy use', () => {
    expect(typeof vi.fn).toBe('function');
  });
});
