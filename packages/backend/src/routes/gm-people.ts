import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../lib/errors.js';

export const gmPeopleRouter = Router();
gmPeopleRouter.use(requireAuth, requireVerified);

const peopleDataSchema = z.object({
  npcs: z.array(z.record(z.string(), z.unknown())).default([]),
  parties: z.array(z.record(z.string(), z.unknown())).default([]),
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

    const memberCharIds: string[] = [];
    for (const party of parties) {
      for (const m of party.members) {
        if (m.character?.id) memberCharIds.push(m.character.id);
      }
    }

    let countsByChar = new Map<string, number>();
    if (memberCharIds.length > 0) {
      const grouped = await prisma.characterReviewRequest.groupBy({
        by: ['characterId'],
        where: {
          characterId: { in: memberCharIds },
          status: { in: ['PENDING', 'CHANGES_REQUESTED'] },
        },
        _count: { _all: true },
      });
      countsByChar = new Map(grouped.map(g => [g.characterId, g._count._all]));
    }

    const enriched = parties.map(party => ({
      ...party,
      members: party.members.map(m => ({
        ...m,
        character: m.character
          ? { ...m.character, pendingReviewCount: countsByChar.get(m.character.id) ?? 0 }
          : m.character,
      })),
    }));

    res.json(enriched);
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

/**
 * Verify the requesting user shares an active party with the target character.
 * Returns true if the user is creator, character-member, or GM observer of any
 * party that includes the character.
 */
async function userSharesPartyWithCharacter(userId: string, characterId: string): Promise<boolean> {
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
  return Boolean(sharedParty);
}

/**
 * GET /api/gm/people/character-review/:characterId
 * List all review requests for a character. GM must share a party with the character.
 */
gmPeopleRouter.get('/character-review/:characterId', async (req, res, next) => {
  try {
    const { characterId } = req.params;
    const userId = req.user!.sub;
    if (!(await userSharesPartyWithCharacter(userId, characterId))) {
      throw new NotFoundError('Character not found in any of your parties');
    }

    // Lazily ensure every reviewable item on the character has a review row,
    // so the GM can always Approve / Request Changes on legacy items that
    // pre-date the review-request feature.
    const snapshot = await prisma.character.findUnique({
      where: { id: characterId },
      select: { specialCombatAbilities: true, wordPresets: true, learnedSkills: true },
    });
    if (snapshot) {
      const fields: Array<{ field: 'specialCombatAbilities' | 'wordPresets' | 'learnedSkills'; type: 'SPECIAL_COMBAT_ABILITY' | 'WORD_PRESET' | 'LEARNED_SKILL' }> = [
        { field: 'specialCombatAbilities', type: 'SPECIAL_COMBAT_ABILITY' },
        { field: 'wordPresets', type: 'WORD_PRESET' },
        { field: 'learnedSkills', type: 'LEARNED_SKILL' },
      ];
      const existing = await prisma.characterReviewRequest.findMany({
        where: { characterId },
        select: { itemType: true, itemKey: true },
      });
      const have = new Set(existing.map(r => `${r.itemType}:${r.itemKey}`));
      const toCreate: { characterId: string; itemType: 'SPECIAL_COMBAT_ABILITY' | 'WORD_PRESET' | 'LEARNED_SKILL'; itemKey: string; itemSnapshot: unknown; status: 'PENDING' }[] = [];
      for (const { field, type } of fields) {
        const raw = (snapshot as Record<string, unknown>)[field];
        if (!Array.isArray(raw)) continue;
        for (const item of raw) {
          if (!item || typeof item !== 'object') continue;
          const key = (item as { id?: unknown }).id;
          if (typeof key !== 'string' || key.length === 0) continue;
          if (have.has(`${type}:${key}`)) continue;
          toCreate.push({ characterId, itemType: type, itemKey: key, itemSnapshot: item, status: 'PENDING' });
        }
      }
      if (toCreate.length > 0) {
        await prisma.characterReviewRequest.createMany({
          data: toCreate as never,
          skipDuplicates: true,
        });
      }
    }

    const reviews = await prisma.characterReviewRequest.findMany({
      where: { characterId },
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
    });
    res.json(reviews);
  } catch (e) { next(e); }
});

const requestChangesSchema = z.object({ gmNote: z.string().min(1).max(2000) });

/**
 * POST /api/gm/people/character-review/:reviewId/approve
 * Approve a review request. GM must share a party with the character.
 */
gmPeopleRouter.post('/character-review/:reviewId/approve', async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user!.sub;
    const review = await prisma.characterReviewRequest.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundError('Review request not found');
    if (!(await userSharesPartyWithCharacter(userId, review.characterId))) {
      throw new NotFoundError('Review request not found');
    }
    const updated = await prisma.characterReviewRequest.update({
      where: { id: reviewId },
      data: {
        status: 'APPROVED',
        gmNote: null,
        reviewedById: userId,
        reviewedAt: new Date(),
      },
    });
    res.json(updated);
  } catch (e) { next(e); }
});

/**
 * POST /api/gm/people/character-review/:reviewId/request-changes
 * Request changes on a review request, with a GM note. Same authorization as approve.
 */
gmPeopleRouter.post('/character-review/:reviewId/request-changes', async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user!.sub;
    const { gmNote } = requestChangesSchema.parse(req.body);
    const review = await prisma.characterReviewRequest.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundError('Review request not found');
    if (!(await userSharesPartyWithCharacter(userId, review.characterId))) {
      throw new NotFoundError('Review request not found');
    }
    const updated = await prisma.characterReviewRequest.update({
      where: { id: reviewId },
      data: {
        status: 'CHANGES_REQUESTED',
        gmNote,
        reviewedById: userId,
        reviewedAt: new Date(),
      },
    });
    res.json(updated);
  } catch (e) { next(e); }
});
