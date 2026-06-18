import type { User } from '@prisma/client';
import { prisma } from '../../src/lib/prisma.js';
import { hashPassword } from '../../src/lib/password.js';

export interface CreateUserOverrides {
  email?: string;
  password?: string;
  displayName?: string;
  /** Defaults to true (verified). Pass `false` to leave `emailVerifiedAt` null. */
  emailVerified?: boolean;
}

export interface CreatedUser {
  user: User;
  plainPassword: string;
}

let userCounter = 0;

export async function createUser(overrides: CreateUserOverrides = {}): Promise<CreatedUser> {
  const i = ++userCounter;
  const email = overrides.email ?? `factory-user-${i}-${Date.now()}@test.local`;
  const password = overrides.password ?? 'correct-horse-battery';
  const displayName = overrides.displayName ?? `Factory User ${i}`;
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      displayName,
      emailVerifiedAt: overrides.emailVerified === false ? null : new Date(),
    },
  });
  return { user, plainPassword: password };
}
