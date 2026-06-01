import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Singleton Prisma client. Reuses one instance across hot reloads in dev to
 * prevent exhausting the connection pool.
 */
declare global {
  // Augment global with a singleton handle for hot-reload safety.

  var __wordsmithPrisma: PrismaClient | undefined;
}

function createClient(): PrismaClient {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = global.__wordsmithPrisma ?? createClient();

if (process.env.NODE_ENV !== 'production') {
  global.__wordsmithPrisma = prisma;
}
