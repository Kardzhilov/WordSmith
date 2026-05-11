import { PrismaClient } from '@prisma/client';

/**
 * Singleton Prisma client. Reuses one instance across hot reloads in dev to
 * prevent exhausting the connection pool.
 */
declare global {
  // Augment global with a singleton handle for hot-reload safety.

  var __wordsmithPrisma: PrismaClient | undefined;
}

export const prisma = global.__wordsmithPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  global.__wordsmithPrisma = prisma;
}
