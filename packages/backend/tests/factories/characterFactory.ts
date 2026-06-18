import type { Character } from '@prisma/client';
import { prisma } from '../../src/lib/prisma.js';
import { createUser } from './userFactory.js';

export interface CreateCharacterOverrides {
  /** If omitted, a fresh user is created and used as the owner. */
  userId?: string;
  name?: string;
  species?: string;
  level?: number;
  maxHealth?: number;
  currentHealth?: number;
}

let charCounter = 0;

export async function createCharacter(
  overrides: CreateCharacterOverrides = {},
): Promise<Character> {
  const i = ++charCounter;
  const userId = overrides.userId ?? (await createUser()).user.id;
  const maxHealth = overrides.maxHealth ?? 30;
  return prisma.character.create({
    data: {
      userId,
      name: overrides.name ?? `Factory Character ${i}`,
      species: overrides.species ?? 'Human',
      level: overrides.level ?? 1,
      maxHealth,
      currentHealth: overrides.currentHealth ?? maxHealth,
    },
  });
}
