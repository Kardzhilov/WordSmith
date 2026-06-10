---
description: "Use when editing Express routes, Prisma schema or migrations, auth, backend services, API contracts, or backend tests."
applyTo: "packages/backend/**/*.ts, packages/backend/prisma/**, packages/shared/src/apiContracts.ts"
---
# Backend API Standards

- Keep backend behavior aligned with `packages/shared/src/apiContracts.ts`; update frontend services and tests when API contracts change.
- Use Express 5 patterns already present in the backend. Keep route handlers thin and move domain work into services where the codebase already does so.
- Preserve native auth safety: bcrypt password hashing, JWT access tokens, rotating HttpOnly refresh cookies, and refresh cookies scoped to `/api/auth`.
- Never log secrets, passwords, tokens, cookies, reset tokens, or verification tokens.
- Prisma migrations are immutable once committed. Add a new migration for schema changes instead of editing existing committed migrations.
- Backend tests use Vitest + Supertest. Test DB names must include `test`; do not bypass the guard in `tests/setup.ts`.
- Backend startup requires `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` of at least 32 characters.
- For endpoint changes, cover success, auth failure, validation failure, and relevant persistence behavior.
