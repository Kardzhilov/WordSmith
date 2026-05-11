import { describe, it, expect } from 'vitest';
import { HttpError, BadRequestError, UnauthorizedError } from '../src/lib/errors.js';

describe('HttpError hierarchy', () => {
  it('preserves status, code, and message', () => {
    const err = new HttpError(418, 'TEAPOT', "I'm a teapot");
    expect(err.status).toBe(418);
    expect(err.code).toBe('TEAPOT');
    expect(err.message).toBe("I'm a teapot");
  });

  it('BadRequestError defaults to 400/BAD_REQUEST', () => {
    const err = new BadRequestError();
    expect(err.status).toBe(400);
    expect(err.code).toBe('BAD_REQUEST');
  });

  it('UnauthorizedError defaults to 401/UNAUTHORIZED', () => {
    const err = new UnauthorizedError();
    expect(err.status).toBe(401);
    expect(err.code).toBe('UNAUTHORIZED');
  });
});
