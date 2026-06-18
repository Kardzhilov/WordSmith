import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { z, ZodError } from 'zod';
import { errorHandler, notFoundHandler } from './errorHandler.js';
import {
  HttpError,
  BadRequestError,
  UnauthorizedError,
  NotFoundError,
  ConflictError,
} from '../lib/errors.js';

function appWith(handler: express.RequestHandler) {
  const app = express();
  app.use(express.json());
  app.get('/boom', handler);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('notFoundHandler', () => {
  it('returns 404 for unknown routes with a structured error body', async () => {
    const app = express();
    app.use(notFoundHandler);
    app.use(errorHandler);
    const res = await request(app).get('/no-such-route');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).toMatch(/GET \/no-such-route/);
  });
});

describe('errorHandler', () => {
  it('maps ZodError to 400 VALIDATION_ERROR with details', async () => {
    const schema = z.object({ name: z.string() });
    const res = await request(
      appWith((_req, _res, next) => {
        try {
          schema.parse({ name: 42 });
        } catch (err) {
          next(err);
        }
      }),
    ).get('/boom');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it.each([
    [new BadRequestError('bad'), 400, 'BAD_REQUEST'],
    [new UnauthorizedError(), 401, 'UNAUTHORIZED'],
    [new NotFoundError('missing'), 404, 'NOT_FOUND'],
    [new ConflictError('dup'), 409, 'CONFLICT'],
  ] as const)('maps %p to status %i code %s', async (err, status, code) => {
    const res = await request(appWith((_req, _res, next) => next(err))).get('/boom');
    expect(res.status).toBe(status);
    expect(res.body.error.code).toBe(code);
  });

  it('maps HttpError details through to the response body', async () => {
    const err = new BadRequestError('bad', { field: 'email' });
    const res = await request(appWith((_req, _res, next) => next(err))).get('/boom');
    expect(res.body.error.details).toEqual({ field: 'email' });
  });

  it('maps a bare Error to 500 INTERNAL_ERROR', async () => {
    const res = await request(
      appWith((_req, _res, next) => next(new Error('boom'))),
    ).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });

  it('still classifies ZodError when raised synchronously inside a handler', async () => {
    const res = await request(
      appWith((_req, _res, next) => {
        next(new ZodError([]));
      }),
    ).get('/boom');
    expect(res.status).toBe(400);
  });

  it('does not leak details for a generic HttpError instance', async () => {
    const res = await request(
      appWith((_req, _res, next) => next(new HttpError(503, 'BUSY', 'try later'))),
    ).get('/boom');
    expect(res.status).toBe(503);
    expect(res.body.error).toEqual({ code: 'BUSY', message: 'try later', details: undefined });
  });
});
