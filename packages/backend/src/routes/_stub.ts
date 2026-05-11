import { Router } from 'express';

/**
 * Stub router that responds 501 NOT_IMPLEMENTED for every method until the
 * matching domain step lands.
 */
export function makeStubRouter(name: string): Router {
  const r = Router();
  r.use((_req, res) => {
    res.status(501).json({
      error: {
        code: 'NOT_IMPLEMENTED',
        message: `${name} endpoints are not yet implemented (Phase 1 in progress)`,
      },
    });
  });
  return r;
}
