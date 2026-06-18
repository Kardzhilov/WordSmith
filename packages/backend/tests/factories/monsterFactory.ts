import type { CustomMonster } from '@prisma/client';
import { prisma } from '../../src/lib/prisma.js';
import { createUser } from './userFactory.js';

export interface CreateCustomMonsterOverrides {
  /** If omitted, a fresh user is created and used as the owner. */
  userId?: string;
  name?: string;
  rank?: string;
  data?: Record<string, unknown>;
}

let monsterCounter = 0;

export async function createCustomMonster(
  overrides: CreateCustomMonsterOverrides = {},
): Promise<CustomMonster> {
  const i = ++monsterCounter;
  const userId = overrides.userId ?? (await createUser()).user.id;
  return prisma.customMonster.create({
    data: {
      userId,
      name: overrides.name ?? `Factory Beast ${i}`,
      rank: overrides.rank ?? 'Common',
      data: overrides.data ?? { hp: 10, attack: 2 },
    },
  });
}
