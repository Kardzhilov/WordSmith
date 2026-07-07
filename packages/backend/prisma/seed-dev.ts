// WordSmith dev-only database seed (orchestrator with side effects).
//
// SECURITY / SCOPE: This script writes hard-coded DEV-ONLY credentials to the
// local database. It refuses to run when NODE_ENV=production (guard below) and
// is invoked only from `make dev` / the `seed:dev` npm script — never from the
// production Dockerfile CMD or docker compose prod flow. Passwords are stored
// as bcrypt hashes via the shared hashPassword helper, never in plaintext.
//
// Idempotent: keyed upserts (User.email, Party.inviteCode, PartyMember compound
// unique) plus find-by-(userId, name) for characters and scoped loot reset mean
// re-running yields identical database state.
import 'dotenv/config';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/password.js';
import {
  TEST_ACCOUNTS,
  TEST_PASSWORD,
  PARTY_INVITE_CODE,
  PARTY_NAME,
  buildPrimaryCharacter,
  buildSecondaryCharacter,
  buildOtherCharacters,
  buildPartyLoot,
  renderCredentialsTable,
  type SeedCharacterInput,
} from '../src/devSeed/seedDevData.js';

function assertNotProduction(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('seed-dev refuses to run with NODE_ENV=production');
  }
}

/** Map a pure character input to Prisma create/update data for a given user. */
function toCharacterData(input: SeedCharacterInput, userId: string): Prisma.CharacterUncheckedCreateInput {
  return {
    userId,
    name: input.name,
    species: input.species,
    level: input.level,
    xp: input.xp,
    growth: input.growth,
    growthGain: input.growthGain,
    age: input.age,
    maxHealth: input.maxHealth,
    currentHealth: input.currentHealth,
    maxStamina: input.maxStamina,
    currentStamina: input.currentStamina,
    defense: input.defense,
    regenerationRate: input.regenerationRate,
    speed: input.speed,
    shield: input.shield,
    words: input.words,
    wordsNum: input.wordsNum,
    credits: input.credits,
    specialCombatAbilities: input.specialCombatAbilities ?? Prisma.DbNull,
    inventory: input.inventory ?? Prisma.DbNull,
  };
}

/** Create or update a character keyed on its stable (userId, name) pair. */
async function upsertCharacterByName(
  client: PrismaClient,
  input: SeedCharacterInput,
  userId: string,
): Promise<string> {
  const data = toCharacterData(input, userId);
  const existing = await client.character.findFirst({ where: { userId, name: input.name } });
  if (existing) {
    await client.character.update({ where: { id: existing.id }, data });
    return existing.id;
  }
  const created = await client.character.create({ data });
  return created.id;
}

/**
 * Idempotently seed the five dev accounts, their characters, the shared party,
 * memberships, and loot. Safe to run repeatedly. Refuses to run in production.
 */
export async function seedDev(client: PrismaClient = prisma): Promise<void> {
  assertNotProduction();

  const passwordHash = await hashPassword(TEST_PASSWORD);
  const emailVerifiedAt = new Date();

  // 1. Users.
  const usersByEmail = new Map<string, string>();
  for (const account of TEST_ACCOUNTS) {
    const user = await client.user.upsert({
      where: { email: account.email },
      create: {
        email: account.email,
        displayName: account.displayName,
        passwordHash,
        emailVerifiedAt,
      },
      update: {
        displayName: account.displayName,
        passwordHash,
        emailVerifiedAt,
      },
    });
    usersByEmail.set(account.email, user.id);
  }

  const mainUserId = usersByEmail.get('test@test.test');
  if (!mainUserId) {
    throw new Error('seed-dev: main account test@test.test was not created');
  }

  // 2. Characters. Main account gets a fleshed primary + a blank secondary;
  //    each other account gets one character. Party members are the primary
  //    character (admin) plus the four other-account characters (standard).
  const primary = buildPrimaryCharacter();
  const primaryCharacterId = await upsertCharacterByName(client, primary, mainUserId);
  await upsertCharacterByName(client, buildSecondaryCharacter(), mainUserId);

  const otherAccounts = TEST_ACCOUNTS.filter((a) => a.email !== 'test@test.test');
  const otherCharacters = buildOtherCharacters();
  const memberEntries: Array<{ characterId: string; role: string }> = [
    { characterId: primaryCharacterId, role: 'admin' },
  ];
  for (let i = 0; i < otherAccounts.length; i++) {
    const account = otherAccounts[i];
    const userId = usersByEmail.get(account.email)!;
    const characterId = await upsertCharacterByName(client, otherCharacters[i], userId);
    memberEntries.push({ characterId, role: account.partyRole });
  }

  // 3. Party (keyed on the fixed invite code).
  const party = await client.party.upsert({
    where: { inviteCode: PARTY_INVITE_CODE },
    create: {
      name: PARTY_NAME,
      description: 'Auto-seeded dev party for local testing.',
      inviteCode: PARTY_INVITE_CODE,
      createdById: mainUserId,
    },
    update: {
      name: PARTY_NAME,
      createdById: mainUserId,
    },
  });

  // 4. Party members (compound-unique upsert).
  for (const entry of memberEntries) {
    await client.partyMember.upsert({
      where: { partyId_characterId: { partyId: party.id, characterId: entry.characterId } },
      create: { partyId: party.id, characterId: entry.characterId, role: entry.role },
      update: { role: entry.role },
    });
  }

  // 5. Party loot: reset the seed's own named rows, then recreate deterministically.
  const lootDescriptors = buildPartyLoot();
  await client.partyLoot.deleteMany({
    where: { partyId: party.id, name: { in: lootDescriptors.map((l) => l.name) } },
  });
  for (const loot of lootDescriptors) {
    await client.partyLoot.create({
      data: {
        partyId: party.id,
        name: loot.name,
        description: loot.description,
        quantity: loot.quantity,
        holderCharacterId: loot.heldByPrimary ? primaryCharacterId : null,
      },
    });
  }
}

async function main(): Promise<void> {
  assertNotProduction();
  await seedDev(prisma);
  const rows = TEST_ACCOUNTS.map((a) => ({ displayName: a.displayName, email: a.email }));
  console.log(renderCredentialsTable(rows, TEST_PASSWORD));
  await prisma.$disconnect();
}

// Direct-invoke guard: only run main() when executed as a script (via tsx),
// not when imported by tests.
const invokedDirectly = (() => {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (invokedDirectly) {
  main().catch(async (error) => {
    console.error('seed-dev failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });
}
