import type { Request } from 'express';
import { BadRequestError } from '../lib/errors.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-7][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Validate that a route param is a valid UUID.
 * Returns the validated string or throws a BadRequestError.
 * Use inside route handlers to both validate and narrow the type.
 */
export function requireUuidParam(req: Request, paramName: string): string {
  const value = req.params[paramName];
  if (!value || typeof value !== 'string' || !UUID_RE.test(value)) {
    throw new BadRequestError(`Invalid ${paramName} format`);
  }
  return value;
}
