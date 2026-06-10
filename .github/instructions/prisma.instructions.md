---
description: "Use when changing Prisma schema, migrations, database access, seed data, or persistence-related backend behavior."
applyTo: "packages/backend/prisma/**, packages/backend/src/**/*.ts, packages/backend/tests/**/*.ts"
---
# Prisma And Database Standards

- Never edit a committed migration after merge. Add a new migration for schema changes.
- Keep schema changes synchronized with backend services, shared API contracts, and docs/configuration when behavior changes.
- The Vitest database must have `test` in its name. Do not bypass the safety guard.
- Prefer explicit relation loading and pagination for list endpoints that can grow.
- Avoid raw SQL unless the query cannot be expressed safely with Prisma; parameterize any raw query.
- Test persistence behavior with backend integration tests and realistic setup/teardown.
