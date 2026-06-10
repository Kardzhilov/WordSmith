---
title: Add a new API endpoint
summary: Add a backend route, wire it into the app, validate the body, write a test, and surface the shape to the frontend.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Add a new API endpoint

## Before you start

- The dev environment is running ([getting-started](../tutorials/getting-started.md)).
- You know which router the endpoint belongs in. If you need a new router, copy the simplest existing one ([health.ts](../../packages/backend/src/routes/health.ts)) as a template.

## 1. Decide the contract

Pick HTTP method, path, request body, response body, and status codes. If the endpoint introduces a new type that the frontend will consume, add it to [`packages/shared/src/apiContracts.ts`](../../packages/shared/src/apiContracts.ts) first.

> [!TIP]
> Keep `@wordsmith/shared` strictly to types crossing the wire ([ADR 0010](../adr/0010-shared-types-package-for-api-contracts.md)). No runtime imports.

## 2. Write the route handler

Add the handler to the appropriate file in [`packages/backend/src/routes/`](../../packages/backend/src/routes/). Follow the existing patterns:

```ts
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../lib/errors.js';

export const myRouter = Router();
myRouter.use(requireAuth, requireVerified);

const bodySchema = z.object({
  name: z.string().min(1).max(120),
});

myRouter.post('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const body = bodySchema.parse(req.body);
    const result = await prisma.myModel.create({
      data: { ...body, userId: req.user!.sub },
    });
    res.status(201).json(result);
  } catch (e) { next(e); }
});
```

Conventions you must follow:

- **Validate every body and param with Zod.** Errors flow through `errorHandler` and emit the standard envelope.
- **Wrap in `try / catch (e) { next(e); }`.** Async errors must reach the error handler.
- **Scope every read and write to `req.user.sub`.** No cross-user reads unless the visibility rule is explicit (see [api/parties.md](../reference/api/parties.md) for an example).
- **Use `requireUuidParam` for path UUIDs.** It rejects malformed ids with `400 BAD_REQUEST`.
- **Use the `lib/errors.js` classes (`BadRequestError`, `NotFoundError`, `ForbiddenError`, `ConflictError`).** They carry the correct status and code.

## 3. Mount the router

If you added a new router file, mount it in [`packages/backend/src/app.ts`](../../packages/backend/src/app.ts):

```ts
import { myRouter } from './routes/my.js';
// ...
app.use('/api/my', myRouter);
```

The mount point feeds into the rate-limit chain you already inherit (`globalRateLimit`).

## 4. Write a Vitest integration test

Add a file under [`packages/backend/tests/`](../../packages/backend/tests/). Use Supertest against the app from `createApp()`. See [`tests/auth.test.ts`](../../packages/backend/tests/auth.test.ts) for the canonical pattern.

```ts
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const app = createApp();

describe('POST /api/my/:id', () => {
  it('rejects unauthenticated requests', async () => {
    const res = await request(app).post('/api/my/00000000-0000-7000-8000-000000000000');
    expect(res.status).toBe(401);
  });
});
```

The test setup in [`tests/setup.ts`](../../packages/backend/tests/setup.ts) ensures a clean DB; refuses to run if `DATABASE_URL` doesn't contain `test`.

## 5. Run lint, build, test

```bash
npm -w @wordsmith/backend run lint
npm -w @wordsmith/backend run build
npm -w @wordsmith/backend run test
```

All three must pass.

## 6. Add the API reference page entry

In [`docs/reference/api/`](../reference/api/), update the router's page (or add a new one if it's a new router). Mirror the format of the existing pages: endpoint, body shape, response codes, example `curl`.

Add a row to [`docs/reference/api/index.md`](../reference/api/index.md) if you added a new router.

## 7. Wire the frontend

In [`packages/frontend/src/services/apiClient.ts`](../../packages/frontend/src/services/apiClient.ts) add a wrapper:

```ts
export async function apiMyCreate(id: string, body: { name: string }) {
  return apiRequest<MyResult>(`/my/${id}`, { method: 'POST', body });
}
```

Call it from your component. The wrapper automatically handles bearer-auth attachment and 401 → refresh-retry.

## See also

- [API conventions](../reference/api/index.md) — error envelope and auth rules.
- [Shared types reference](../reference/shared-types.md).
- [How-to: write a backend integration test](write-a-backend-integration-test.md).
- [How-to: add a Prisma migration](add-a-prisma-migration.md) — if the endpoint needs a schema change.
