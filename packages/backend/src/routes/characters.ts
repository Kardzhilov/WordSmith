import { Router } from 'express';
import { z } from 'zod';
import { CHARACTER_SPECIES } from '@wordsmith/shared';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { ConflictError, NotFoundError } from '../lib/errors.js';
import { syncCharacterReviewRequests, type ReviewNoteInput } from '../lib/characterReviewDiff.js';
import { buildRollbackUpdate, selectRemovedEvents } from '../lib/levelEventRollback.js';

export const charactersRouter = Router();
charactersRouter.use(requireAuth, requireVerified);

// Permissive payload: characters carry many JSONB fields whose shapes are
// owned by the frontend's existing domain types. Validate identity-bearing
// scalars; pass JSON through.
const characterPayload = z.object({
  name: z.string().min(1).max(120),
  species: z.enum(CHARACTER_SPECIES),
  level: z.number().int().min(0).default(1),
  xp: z.number().int().min(0).default(0),
  growth: z.number().int().default(0),
  growthGain: z.number().int().default(0),
  age: z.number().int().default(0),
  currentHealth: z.number().int().default(0),
  maxHealth: z.number().int().default(0),
  defense: z.number().int().default(0),
  regenerationRate: z.number().int().default(0),
  currentStamina: z.number().int().default(0),
  maxStamina: z.number().int().default(0),
  speed: z.number().int().default(0),
  shield: z.boolean().default(false),
  words: z.array(z.string()).default([]),
  wordsNum: z.number().int().default(0),
  favAbility: z.boolean().default(false),
  interjections: z.number().int().default(0),
  credits: z.number().int().default(0),
  schemaVersion: z.number().int().default(1),
  modifiers: z.unknown().optional(),
  notes: z.unknown().optional(),
  vitalityChecks: z.unknown().optional(),
  learnedSkills: z.unknown().optional(),
  wordPresets: z.unknown().optional(),
  proficientWeapons: z.unknown().optional(),
  creatures: z.unknown().optional(),
  inventory: z.unknown().optional(),
  specialCombatAbilities: z.unknown().optional(),
  sharingInfo: z.unknown().optional(),
  parties: z.unknown().optional(),
  channelingStone: z.string().max(80).nullable().optional(),
});

const reviewItemTypeSchema = z.enum(['SPECIAL_COMBAT_ABILITY', 'WORD_PRESET', 'LEARNED_SKILL']);
const reviewNoteSchema = z.object({
  itemType: reviewItemTypeSchema,
  itemKey: z.string().min(1).max(200),
  note: z.string().max(2000),
});

charactersRouter.get('/', async (req, res, next) => {
  try {
    const list = await prisma.character.findMany({
      where: { userId: req.user!.sub },
      orderBy: { updatedAt: 'desc' },
      include: { reviewRequests: true },
    });
    res.json(list);
  } catch (e) { next(e); }
});

charactersRouter.post('/', async (req, res, next) => {
  try {
    const body = characterPayload.parse(req.body);
    const created = await prisma.$transaction(async tx => {
      const c = await tx.character.create({
        data: { ...body, userId: req.user!.sub } as never,
      });
      // Any items with stable ids on first save are treated as new → PENDING reviews.
      await syncCharacterReviewRequests(
        tx as never,
        c.id,
        {},
        {
          specialCombatAbilities: c.specialCombatAbilities as unknown,
          wordPresets: c.wordPresets as unknown,
          learnedSkills: c.learnedSkills as unknown,
        },
      );
      return tx.character.findUnique({ where: { id: c.id }, include: { reviewRequests: true } });
    });
    res.status(201).json(created);
  } catch (e) { next(e); }
});

charactersRouter.get('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const c = await prisma.character.findFirst({
      where: { id, userId: req.user!.sub },
      include: { reviewRequests: true },
    });
    if (!c) throw new NotFoundError('Character not found');
    res.json(c);
  } catch (e) { next(e); }
});

charactersRouter.put('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    // Optimistic concurrency: if client sends the updatedAt it last saw,
    // reject the write if the record has been updated since then.
    const clientUpdatedAt: string | undefined = req.body?.updatedAt;
    const reviewNotes: ReviewNoteInput[] = Array.isArray(req.body?.reviewNotes)
      ? z.array(reviewNoteSchema).parse(req.body.reviewNotes)
      : [];
    const body = characterPayload.partial().parse(req.body);

    const existing = await prisma.character.findFirst({
      where: { id, userId: req.user!.sub },
      select: {
        updatedAt: true,
        specialCombatAbilities: true,
        wordPresets: true,
        learnedSkills: true,
      },
    });
    if (!existing) throw new NotFoundError('Character not found');

    if (clientUpdatedAt) {
      const clientMs = new Date(clientUpdatedAt).getTime();
      const dbMs = existing.updatedAt.getTime();
      // Allow a 1-second skew for clock drift / rapid successive saves
      if (dbMs - clientMs > 1000) {
        throw new ConflictError(
          'Character was modified by another session. Reload before saving.',
          { serverUpdatedAt: existing.updatedAt.toISOString() },
        );
      }
    }

    const updated = await prisma.$transaction(async tx => {
      // Skip the update when the payload only carries side-channel data
      // (e.g. reviewNotes). Prisma's updateMany with `data: {}` returns
      // count: 0, which would otherwise be mistaken for "not found".
      if (Object.keys(body).length > 0) {
        const result = await tx.character.updateMany({
          where: { id, userId: req.user!.sub },
          data: body as never,
        });
        if (result.count === 0) throw new NotFoundError('Character not found');
      }
      const after = await tx.character.findUnique({
        where: { id },
        select: {
          specialCombatAbilities: true,
          wordPresets: true,
          learnedSkills: true,
        },
      });
      await syncCharacterReviewRequests(
        tx as never,
        id,
        {
          specialCombatAbilities: existing.specialCombatAbilities as unknown,
          wordPresets: existing.wordPresets as unknown,
          learnedSkills: existing.learnedSkills as unknown,
        },
        {
          specialCombatAbilities: after?.specialCombatAbilities as unknown,
          wordPresets: after?.wordPresets as unknown,
          learnedSkills: after?.learnedSkills as unknown,
        },
        reviewNotes,
      );
      return tx.character.findUnique({ where: { id }, include: { reviewRequests: true } });
    });
    res.json(updated);
  } catch (e) { next(e); }
});

charactersRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const result = await prisma.character.deleteMany({
      where: { id, userId: req.user!.sub },
    });
    if (result.count === 0) throw new NotFoundError('Character not found');
    res.status(204).end();
  } catch (e) { next(e); }
});

// --- Level-up history timeline -------------------------------------------------

const levelEventKindSchema = z.enum(['XP_LEVEL_UP', 'GROWTH_SPEND', 'WORD_SLOT_CHANGE']);
const createLevelEventSchema = z.object({
  kind: levelEventKindSchema,
  summary: z.string().min(1).max(200),
  payload: z.unknown(),
  beforeSnapshot: z.record(z.string(), z.unknown()),
  characterUpdatedAt: z.string().datetime().optional(),
});

async function findOwnedCharacterOrThrow(id: string, userId: string) {
  const character = await prisma.character.findFirst({
    where: { id, userId },
    select: { id: true, updatedAt: true },
  });
  if (!character) throw new NotFoundError('Character not found');
  return character;
}

charactersRouter.get('/:id/level-events', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    await findOwnedCharacterOrThrow(id, req.user!.sub);
    const events = await prisma.characterLevelEvent.findMany({
      where: { characterId: id },
      orderBy: { sequence: 'desc' },
    });
    res.json(events);
  } catch (e) { next(e); }
});

charactersRouter.post('/:id/level-events', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const body = createLevelEventSchema.parse(req.body);

    const created = await prisma.$transaction(async (tx) => {
      const character = await tx.character.findFirst({
        where: { id, userId: req.user!.sub },
        select: { updatedAt: true },
      });
      if (!character) throw new NotFoundError('Character not found');

      if (body.characterUpdatedAt) {
        const clientMs = new Date(body.characterUpdatedAt).getTime();
        const dbMs = character.updatedAt.getTime();
        // Same 1s skew tolerance as PUT /characters/:id.
        if (dbMs - clientMs > 1000) {
          throw new ConflictError(
            'Character was modified by another session. Reload before recording history.',
            { serverUpdatedAt: character.updatedAt.toISOString() },
          );
        }
      }

      const last = await tx.characterLevelEvent.findFirst({
        where: { characterId: id },
        orderBy: { sequence: 'desc' },
        select: { sequence: true },
      });
      const nextSequence = (last?.sequence ?? 0) + 1;

      return tx.characterLevelEvent.create({
        data: {
          characterId: id,
          sequence: nextSequence,
          kind: body.kind,
          summary: body.summary,
          payload: (body.payload ?? {}) as object,
          beforeSnapshot: body.beforeSnapshot as object,
        },
      });
    });

    res.status(201).json(created);
  } catch (e) { next(e); }
});

charactersRouter.post('/:id/level-events/:eventId/rollback', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const eventId = requireUuidParam(req, 'eventId');

    const result = await prisma.$transaction(async (tx) => {
      const character = await tx.character.findFirst({
        where: { id, userId: req.user!.sub },
        select: { id: true },
      });
      if (!character) throw new NotFoundError('Character not found');

      const target = await tx.characterLevelEvent.findFirst({
        where: { id: eventId, characterId: id },
      });
      if (!target) throw new NotFoundError('Level event not found');

      const update = buildRollbackUpdate(target.beforeSnapshot);
      if (Object.keys(update).length > 0) {
        await tx.character.update({
          where: { id },
          data: update as never,
        });
      }

      const allEvents = await tx.characterLevelEvent.findMany({
        where: { characterId: id },
        orderBy: { sequence: 'asc' },
      });
      const removed = selectRemovedEvents(allEvents, target.sequence);

      await tx.characterLevelEvent.deleteMany({
        where: { characterId: id, sequence: { gte: target.sequence } },
      });

      const updatedCharacter = await tx.character.findUnique({
        where: { id },
        include: { reviewRequests: true },
      });

      return { character: updatedCharacter, removedEvents: removed };
    });

    res.json(result);
  } catch (e) { next(e); }
});
