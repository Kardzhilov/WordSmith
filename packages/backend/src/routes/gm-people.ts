import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../lib/errors.js';

export const gmPeopleRouter = Router();
gmPeopleRouter.use(requireAuth, requireVerified);

const peopleDataSchema = z.object({
  npcs: z.array(z.record(z.unknown())).default([]),
  parties: z.array(z.record(z.unknown())).default([]),
});

/** GET /api/gm/people — return the user's GM people data (or empty) */
gmPeopleRouter.get('/', async (req, res, next) => {
  try {
    const row = await prisma.gmPeopleData.findUnique({
      where: { userId: req.user!.sub },
    });
    res.json(row?.data ?? { npcs: [], parties: [] });
  } catch (e) { next(e); }
});

/** PUT /api/gm/people — upsert the user's GM people data */
gmPeopleRouter.put('/', async (req, res, next) => {
  try {
    const body = peopleDataSchema.parse(req.body);
    const row = await prisma.gmPeopleData.upsert({
      where: { userId: req.user!.sub },
      create: { userId: req.user!.sub, data: body as never },
      update: { data: body as never },
    });
    res.json(row.data);
  } catch (e) { next(e); }
});

/**
 * GET /api/gm/party-members
 * Returns ALL parties the current user is involved in (creator, any member role, or GM observer),
 * with full member details including live character stats so the GM can track everyone's status.
 */
gmPeopleRouter.get('/party-members', async (req, res, next) => {
  try {
    // Find all characters belonging to this user
    const userChars = await prisma.character.findMany({
      where: { userId: req.user!.sub },
      select: { id: true },
    });
    const charIds = userChars.map(c => c.id);

    // Find parties where user is creator, any member, or a GM observer
    const parties = await prisma.party.findMany({
      where: {
        OR: [
          { createdById: req.user!.sub },
          { members: { some: { characterId: { in: charIds } } } },
          { gmObservers: { some: { userId: req.user!.sub } } },
        ],
      },
      include: {
        members: {
          include: {
            character: {
              select: {
                id: true,
                name: true,
                species: true,
                level: true,
                xp: true,
                currentHealth: true,
                maxHealth: true,
                currentStamina: true,
                maxStamina: true,
                defense: true,
                regenerationRate: true,
                speed: true,
                words: true,
                sharedStats: { select: { stats: true, shareToken: true, lastUpdated: true } },
              },
            },
          },
        },
        gmObservers: {
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json(parties);
  } catch (e) { next(e); }
});

/**
 * GET /api/gm/people/character-stats/:characterId
 * Allows a GM (creator, admin/gm member, or gmObserver) to fetch live stats for
 * a character that is a member of one of their parties.
 */
gmPeopleRouter.get('/character-stats/:characterId', async (req, res, next) => {
  try {
    const { characterId } = req.params;
    const userId = req.user!.sub;

    // Find all characters belonging to this user
    const userChars = await prisma.character.findMany({
      where: { userId },
      select: { id: true },
    });
    const charIds = userChars.map(c => c.id);

    // Verify requesting user is authorised to view this character's stats:
    // they must be creator/member/observer of a party that includes this character.
    const sharedParty = await prisma.party.findFirst({
      where: {
        AND: [
          { members: { some: { characterId } } }, // target character is in this party
          {
            OR: [
              { createdById: userId },
              { members: { some: { characterId: { in: charIds } } } },
              { gmObservers: { some: { userId } } },
            ],
          },
        ],
      },
      select: { id: true },
    });
    if (!sharedParty) throw new NotFoundError('Character not found in any of your parties');

    const character = await prisma.character.findUnique({
      where: { id: characterId },
      select: {
        id: true, name: true, species: true, level: true,
        xp: true, currentHealth: true, maxHealth: true,
        currentStamina: true, maxStamina: true,
        defense: true, regenerationRate: true, speed: true,
        words: true,
        sharedStats: { select: { stats: true, shareToken: true, lastUpdated: true } },
      },
    });
    if (!character) throw new NotFoundError('Character not found');
    res.json(character);
  } catch (e) { next(e); }
});

/**
 * GET /api/gm/people/character-profile/:characterId
 * Full read-only profile for a GM: stats, inventory, skills, abilities, notes.
 * Auth: requesting user must share a party with the target character.
 */
gmPeopleRouter.get('/character-profile/:characterId', async (req, res, next) => {
  try {
    const { characterId } = req.params;
    const userId = req.user!.sub;

    const userChars = await prisma.character.findMany({
      where: { userId },
      select: { id: true },
    });
    const charIds = userChars.map(c => c.id);

    const sharedParty = await prisma.party.findFirst({
      where: {
        AND: [
          { members: { some: { characterId } } },
          {
            OR: [
              { createdById: userId },
              { members: { some: { characterId: { in: charIds } } } },
              { gmObservers: { some: { userId } } },
            ],
          },
        ],
      },
      select: { id: true },
    });
    if (!sharedParty) throw new NotFoundError('Character not found in any of your parties');

    const character = await prisma.character.findUnique({
      where: { id: characterId },
      select: {
        id: true, name: true, species: true, level: true,
        xp: true, growth: true, age: true,
        currentHealth: true, maxHealth: true,
        currentStamina: true, maxStamina: true,
        defense: true, regenerationRate: true, speed: true,
        shield: true, words: true, wordsNum: true,
        favAbility: true, credits: true,
        learnedSkills: true,
        inventory: true,
        specialCombatAbilities: true,
        notes: true,
        wordPresets: true,
        modifiers: true,
        channelingStone: true,
      },
    });
    if (!character) throw new NotFoundError('Character not found');
    res.json(character);
  } catch (e) { next(e); }
});
