import { randomBytes } from 'crypto';
import type { Party } from '@prisma/client';
import { prisma } from '../../src/lib/prisma.js';
import { createUser } from './userFactory.js';

export interface CreatePartyOverrides {
  name?: string;
  description?: string;
  rank?: string;
  /** If omitted, a fresh user is created and used as the creator. */
  createdById?: string;
  inviteCode?: string;
}

let partyCounter = 0;

export async function createParty(overrides: CreatePartyOverrides = {}): Promise<Party> {
  const i = ++partyCounter;
  const createdById =
    overrides.createdById ?? (await createUser()).user.id;
  return prisma.party.create({
    data: {
      name: overrides.name ?? `Factory Party ${i}`,
      description: overrides.description ?? null,
      rank: overrides.rank ?? null,
      createdById,
      inviteCode:
        overrides.inviteCode ?? randomBytes(8).toString('hex'),
    },
  });
}
