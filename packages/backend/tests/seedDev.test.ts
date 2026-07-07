import { describe, it, expect, afterEach } from 'vitest';
import { prisma } from '../src/lib/prisma.js';
import { verifyPassword } from '../src/lib/password.js';
import { seedDev } from '../prisma/seed-dev.js';
import {
  TEST_PASSWORD,
  PARTY_INVITE_CODE,
  buildPrimaryCharacter,
} from '../src/devSeed/seedDevData.js';

async function counts() {
  const [users, characters, parties, members, loot] = await Promise.all([
    prisma.user.count(),
    prisma.character.count(),
    prisma.party.count(),
    prisma.partyMember.count(),
    prisma.partyLoot.count(),
  ]);
  return { users, characters, parties, members, loot };
}

describe('seedDev', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('creates 5 loginable, verified users', async () => {
    await seedDev(prisma);

    expect(await prisma.user.count()).toBe(5);
    const users = await prisma.user.findMany();
    expect(users.every((u) => u.passwordHash != null && u.emailVerifiedAt != null)).toBe(true);

    const main = await prisma.user.findUniqueOrThrow({ where: { email: 'test@test.test' } });
    expect(await verifyPassword(TEST_PASSWORD, main.passwordHash!)).toBe(true);
  });

  it('wires the party with the main account as admin owner and the others as standard members', async () => {
    await seedDev(prisma);

    const party = await prisma.party.findUniqueOrThrow({
      where: { inviteCode: PARTY_INVITE_CODE },
      include: { members: { include: { character: { include: { user: true } } } } },
    });
    const main = await prisma.user.findUniqueOrThrow({ where: { email: 'test@test.test' } });
    expect(party.createdById).toBe(main.id);
    expect(party.members).toHaveLength(5);

    const adminMembers = party.members.filter((m) => m.role === 'admin');
    expect(adminMembers).toHaveLength(1);
    expect(adminMembers[0].character.user.email).toBe('test@test.test');
    expect(party.members.filter((m) => m.role === 'standard')).toHaveLength(4);
  });

  it('gives the main account a fleshed primary and a blank secondary character', async () => {
    await seedDev(prisma);

    const main = await prisma.user.findUniqueOrThrow({ where: { email: 'test@test.test' } });
    const chars = await prisma.character.findMany({ where: { userId: main.id } });
    expect(chars).toHaveLength(2);

    const primaryName = buildPrimaryCharacter().name;
    const primary = chars.find((c) => c.name === primaryName)!;
    const secondary = chars.find((c) => c.name !== primaryName)!;

    expect(primary.words.length).toBeGreaterThanOrEqual(4);
    expect(Array.isArray(primary.specialCombatAbilities)).toBe(true);
    expect((primary.specialCombatAbilities as unknown[]).length).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(primary.inventory)).toBe(true);

    expect(secondary.level).toBe(1);
    expect(secondary.words).toEqual([]);
    expect(secondary.specialCombatAbilities).toBeNull();
    expect(secondary.inventory).toBeNull();
  });

  it('adds party loot, some held by the primary character', async () => {
    await seedDev(prisma);

    const party = await prisma.party.findUniqueOrThrow({ where: { inviteCode: PARTY_INVITE_CODE } });
    const loot = await prisma.partyLoot.findMany({ where: { partyId: party.id } });
    expect(loot.length).toBeGreaterThanOrEqual(1);

    const main = await prisma.user.findUniqueOrThrow({ where: { email: 'test@test.test' } });
    const primary = await prisma.character.findFirstOrThrow({
      where: { userId: main.id, name: buildPrimaryCharacter().name },
    });
    expect(loot.some((l) => l.holderCharacterId === primary.id)).toBe(true);
  });

  it('is idempotent: running twice leaves row counts and fields unchanged', async () => {
    await seedDev(prisma);
    const first = await counts();
    const partyBefore = await prisma.party.findUniqueOrThrow({ where: { inviteCode: PARTY_INVITE_CODE } });

    await seedDev(prisma);
    const second = await counts();
    const partyAfter = await prisma.party.findUniqueOrThrow({ where: { inviteCode: PARTY_INVITE_CODE } });

    expect(second).toEqual(first);
    expect(partyAfter.name).toBe(partyBefore.name);

    const main = await prisma.user.findUniqueOrThrow({ where: { email: 'test@test.test' } });
    const primary = await prisma.character.findFirstOrThrow({
      where: { userId: main.id, name: buildPrimaryCharacter().name },
    });
    expect(primary.level).toBe(buildPrimaryCharacter().level);
  });

  it('refuses to run and writes nothing when NODE_ENV is production', async () => {
    process.env.NODE_ENV = 'production';
    await expect(seedDev(prisma)).rejects.toThrow(/production/i);
    expect(await prisma.user.count()).toBe(0);
  });
});
