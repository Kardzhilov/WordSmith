import { describe, it, expect } from 'vitest';
import {
  HttpError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from './errors.js';

describe('HttpError', () => {
  it('exposes status, code, message, details', () => {
    const err = new HttpError(418, 'TEAPOT', 'short and stout', { side: 'handle' });
    expect(err.status).toBe(418);
    expect(err.code).toBe('TEAPOT');
    expect(err.message).toBe('short and stout');
    expect(err.details).toEqual({ side: 'handle' });
    expect(err.name).toBe('HttpError');
    expect(err).toBeInstanceOf(Error);
  });
});

describe.each([
  [BadRequestError, 400, 'BAD_REQUEST', 'Bad request'],
  [UnauthorizedError, 401, 'UNAUTHORIZED', 'Unauthorized'],
  [ForbiddenError, 403, 'FORBIDDEN', 'Forbidden'],
  [NotFoundError, 404, 'NOT_FOUND', 'Not found'],
  [ConflictError, 409, 'CONFLICT', 'Conflict'],
] as const)('%s', (Ctor, status, code, defaultMsg) => {
  it(`defaults to ${status} ${code} "${defaultMsg}"`, () => {
    const err = new Ctor();
    expect(err.status).toBe(status);
    expect(err.code).toBe(code);
    expect(err.message).toBe(defaultMsg);
    expect(err).toBeInstanceOf(HttpError);
  });

  it('accepts a custom message', () => {
    const err = new Ctor('custom message' as never);
    expect(err.message).toBe('custom message');
  });
});

describe('BadRequestError / ConflictError details', () => {
  it('propagate the details argument', () => {
    const a = new BadRequestError('nope', { field: 'email' });
    const b = new ConflictError('nope', { field: 'email' });
    expect(a.details).toEqual({ field: 'email' });
    expect(b.details).toEqual({ field: 'email' });
  });
});
