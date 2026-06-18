import { describe, it, expect } from 'vitest';
import type { Request } from 'express';
import { requireUuidParam } from './validateParams.js';
import { BadRequestError } from '../lib/errors.js';

const makeReq = (params: Record<string, string>): Request =>
  ({ params } as unknown as Request);

describe('requireUuidParam', () => {
  it('returns the value for a valid UUID', () => {
    const id = '123e4567-e89b-12d3-a456-426614174000';
    expect(requireUuidParam(makeReq({ id }), 'id')).toBe(id);
  });

  it('throws BadRequestError for a missing param', () => {
    expect(() => requireUuidParam(makeReq({}), 'id')).toThrow(BadRequestError);
  });

  it('throws BadRequestError for a malformed UUID', () => {
    expect(() => requireUuidParam(makeReq({ id: 'not-a-uuid' }), 'id')).toThrow(BadRequestError);
  });

  it('throws BadRequestError for the wrong UUID version (e.g. v8 not allowed)', () => {
    const v8 = '123e4567-e89b-82d3-a456-426614174000';
    expect(() => requireUuidParam(makeReq({ id: v8 }), 'id')).toThrow(BadRequestError);
  });

  it('error message names the failing param', () => {
    try {
      requireUuidParam(makeReq({}), 'characterId');
    } catch (e) {
      expect((e as Error).message).toMatch(/characterId/);
    }
  });
});
