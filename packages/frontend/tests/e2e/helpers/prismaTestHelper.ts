/**
 * Direct-DB helper for Playwright tests.
 *
 * Tests bypass email/SMTP by reading verification/reset tokens straight out of
 * the database. They also use this to defensively wipe test users that may
 * have leaked from a previous failed run.
 *
 * The DATABASE_URL must point at the same Postgres instance the backend uses.
 * Default matches docker-compose.yml:
 *   postgresql://wordsmith:wordsmith@localhost:5432/wordsmith
 */
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

let cached: PrismaClient | null = null;

export function getPrisma(): PrismaClient {
  if (cached) return cached;
  const url =
    process.env.DATABASE_URL ??
    'postgresql://wordsmith:wordsmith@localhost:5432/wordsmith';
  const adapter = new PrismaPg({ connectionString: url });
  cached = new PrismaClient({ adapter });
  return cached;
}

export async function disconnectPrisma(): Promise<void> {
  if (cached) {
    await cached.$disconnect();
    cached = null;
  }
}

/**
 * Mark a user's email as verified so they can log in.
 * No-op if the user doesn't exist.
 */
export async function markEmailVerified(email: string): Promise<void> {
  const prisma = getPrisma();
  await prisma.user.updateMany({
    where: { email: email.toLowerCase() },
    data: { emailVerifiedAt: new Date() },
  });
}

/**
 * Defensive cleanup — delete any user with this email and all their owned
 * data. Used at the start of each test run to recover from leaked state.
 */
export async function forceDeleteUser(email: string): Promise<void> {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true },
  });
  if (!user) return;
  await prisma.$transaction([
    prisma.party.deleteMany({ where: { createdById: user.id } }),
    prisma.user.delete({ where: { id: user.id } }),
  ]);
}

/**
 * Read the most-recent unused verification token for a user, returning the
 * token's hash. Tests can't recover the original token (it's hashed in the
 * DB), so they bypass verification by setting `emailVerifiedAt` directly.
 * This helper is exposed for assertions only.
 */
export async function hasPendingVerification(email: string): Promise<boolean> {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, emailVerifiedAt: true },
  });
  if (!user) return false;
  if (user.emailVerifiedAt) return false;
  const token = await prisma.emailVerificationToken.findFirst({
    where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
  });
  return !!token;
}

export async function userExists(email: string): Promise<boolean> {
  const prisma = getPrisma();
  const u = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true },
  });
  return !!u;
}
