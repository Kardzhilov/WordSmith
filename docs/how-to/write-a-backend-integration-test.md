---
title: Write a backend integration test
summary: Add a Vitest + Supertest spec that exercises a route end-to-end against a throwaway test database.
mode: how-to
status: stable
last_updated: 2026-06-10
owners: [wordsmith-maintainers]
---

# Write a backend integration test

## Before you start

- Postgres is running on the same DSN your env points at.
- `TEST_DATABASE_URL` (if set) **must** contain the substring `test` — [`tests/setup.ts`](../../packages/backend/tests/setup.ts) refuses to run otherwise.

## 1. Pick a spec file or create one

Tests live under [`packages/backend/tests/`](../../packages/backend/tests/). One file per route group is the norm. The auth suite at [`tests/auth.test.ts`](../../packages/backend/tests/auth.test.ts) is the canonical reference.

## 2. Author the test

Use Vitest's `describe` / `it` and Supertest's `request(app)` against the Express app:

```ts
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();

describe('GET /api/characters', () => {
  it('returns the caller\'s characters', async () => {
    // Arrange: create + verify + log in a user, get an accessToken.
    const { token } = await loginAsFreshUser(app);
    await prisma.character.create({
      data: { /* ... */, userId: extractSub(token) },
    });

    // Act
    const res = await request(app)
      .get('/api/characters')
      .set('Authorization', `Bearer ${token}`);

    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});
```

`loginAsFreshUser` and friends live in the existing test helpers. Copy from the auth suite if you need a new one.

## 3. Don't share state across tests

The test setup truncates relevant tables between tests. Don't introduce cross-file ordering dependencies.

## 4. Test the unhappy paths

For every new endpoint, add at minimum:

- `401` when the caller is unauthenticated.
- `403` when the caller is authenticated but unverified (for endpoints behind `requireVerified`).
- `404` when the resource id is valid-format but missing.
- `400` when the body fails Zod validation.

The errors flow through [`errorHandler`](../../packages/backend/src/middleware/errorHandler.ts) and emit the standard envelope. Assert on `body.error.code`, not the message string.

## 5. Mock the email service, not the database

Email sending is mocked at the [`emailService`](../../packages/backend/src/services/emailService.ts) boundary so tests assert on token issuance, not deliverability. Do **not** mock Prisma — tests should hit the real DB.

## 6. Run locally

```bash
npm -w @wordsmith/backend run test            # single pass
npm -w @wordsmith/backend run test:watch      # watch
```

A failing assertion prints the diff. Failed tests don't leave the DB in a known state — re-running the suite usually flushes it; otherwise `make WipeDB` is the nuclear option.

## 7. Coverage habits

- New routes ≥ 80% line coverage from these tests is the rough target.
- Pure functions (the diff utility, the JWT helpers) deserve their own focused unit tests.
- Integration over mocking. Prefer "two requests in sequence assert one outcome" over "one request with five mocks".

## See also

- [packages/backend/tests/](../../packages/backend/tests/) — existing specs.
- [tests/setup.ts](../../packages/backend/tests/setup.ts) — the test DB guard.
- [.github/instructions/testing.instructions.md](../../.github/instructions/testing.instructions.md).
- [ADR 0009](../adr/0009-playwright-for-e2e-vitest-for-backend.md).
