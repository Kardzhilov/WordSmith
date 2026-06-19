import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

export const savedEncountersRouter = Router({ mergeParams: true });
savedEncountersRouter.use(requireAuth, requireVerified);

const staticMonsterTemplateSchema = z.object({
  kind: z.literal('staticMonster'),
  rank: z.string().min(1).max(40),
  name: z.string().min(1).max(120),
  quantity: z.number().int().min(1).max(100),
  sourceFile: z.string().min(1).max(240).optional(),
});

const customMonsterTemplateSchema = z.object({
  kind: z.literal('customMonster'),
  customMonsterId: z.string().uuid(),
  rank: z.string().min(1).max(40),
  name: z.string().min(1).max(120),
  quantity: z.number().int().min(1).max(100),
  snapshot: z.unknown().optional(),
});

const partyCharacterTemplateSchema = z.object({
  kind: z.literal('partyCharacter'),
  characterId: z.string().uuid(),
  nameSnapshot: z.string().min(1).max(120),
});

const participantTemplateSchema = z.discriminatedUnion('kind', [
  staticMonsterTemplateSchema,
  customMonsterTemplateSchema,
  partyCharacterTemplateSchema,
]);

const difficultySnapshotSchema = z.object({
  version: z.number().int().min(1),
  label: z.string().min(1).max(80),
  totalThreat: z.number().min(0),
  partySize: z.number().int().min(0),
  averagePartyLevel: z.number().min(0).optional(),
  calculatedAt: z.string().max(80).optional(),
  capabilityGaps: z.array(z.unknown()).max(100).optional(),
}).passthrough();

const savedEncounterSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).nullable().optional(),
  participantTemplates: z.array(participantTemplateSchema).min(1).max(200),
  difficultySnapshot: difficultySnapshotSchema.nullable().optional(),
});

const savedEncounterUpdateSchema = savedEncounterSchema.partial();

async function assertEncounterManager(partyId: string, userId: string): Promise<void> {
  const party = await prisma.party.findFirst({
    where: { id: partyId },
    select: {
      createdById: true,
      members: { where: { character: { userId } }, select: { role: true } },
      gmObservers: { where: { userId }, select: { id: true } },
    },
  });
  if (!party) throw new NotFoundError('Party not found');
  const isCreator = party.createdById === userId;
  const isAdmin = party.members.some((member) => member.role === 'admin' || member.role === 'gm');
  const isGmObserver = party.gmObservers.length > 0;
  if (!isCreator && !isAdmin && !isGmObserver) {
    throw new ForbiddenError('Only the party creator, an admin, or a GM observer can do that');
  }
}

async function validateParticipantTemplates(
  partyId: string,
  userId: string,
  templates: z.infer<typeof participantTemplateSchema>[],
): Promise<void> {
  const partyCharacterIds = templates
    .filter((template) => template.kind === 'partyCharacter')
    .map((template) => template.characterId);
  if (partyCharacterIds.length > 0) {
    const matchingCharacters = await prisma.partyMember.count({
      where: {
        partyId,
        characterId: { in: partyCharacterIds },
      },
    });
    if (matchingCharacters !== new Set(partyCharacterIds).size) {
      throw new BadRequestError('Party character templates must belong to the selected party');
    }
  }

  const customMonsterIds = templates
    .filter((template) => template.kind === 'customMonster')
    .map((template) => template.customMonsterId);
  if (customMonsterIds.length > 0) {
    const matchingMonsters = await prisma.customMonster.count({
      where: {
        userId,
        id: { in: customMonsterIds },
      },
    });
    if (matchingMonsters !== new Set(customMonsterIds).size) {
      throw new BadRequestError('Custom monster templates must belong to the caller');
    }
  }
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

savedEncountersRouter.get('/', async (req, res, next) => {
  try {
    const partyId = requireUuidParam(req, 'id');
    const userId = req.user!.sub;
    await assertEncounterManager(partyId, userId);
    const encounters = await prisma.savedEncounter.findMany({
      where: { partyId, gmUserId: userId },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(encounters);
  } catch (e) { next(e); }
});

savedEncountersRouter.post('/', async (req, res, next) => {
  try {
    const partyId = requireUuidParam(req, 'id');
    const userId = req.user!.sub;
    await assertEncounterManager(partyId, userId);
    const body = savedEncounterSchema.parse(req.body);
    await validateParticipantTemplates(partyId, userId, body.participantTemplates);
    const encounter = await prisma.savedEncounter.create({
      data: {
        gmUserId: userId,
        partyId,
        name: body.name,
        description: body.description ?? null,
        participantTemplates: toJson(body.participantTemplates),
        difficultySnapshot: body.difficultySnapshot === undefined ? undefined : toJson(body.difficultySnapshot),
      },
    });
    res.status(201).json(encounter);
  } catch (e) { next(e); }
});

savedEncountersRouter.put('/:encounterId', async (req, res, next) => {
  try {
    const partyId = requireUuidParam(req, 'id');
    const encounterId = requireUuidParam(req, 'encounterId');
    const userId = req.user!.sub;
    await assertEncounterManager(partyId, userId);
    const body = savedEncounterUpdateSchema.parse(req.body);
    if (body.participantTemplates) {
      await validateParticipantTemplates(partyId, userId, body.participantTemplates);
    }
    const result = await prisma.savedEncounter.updateMany({
      where: { id: encounterId, partyId, gmUserId: userId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.participantTemplates !== undefined ? { participantTemplates: toJson(body.participantTemplates) } : {}),
        ...(body.difficultySnapshot !== undefined ? { difficultySnapshot: toJson(body.difficultySnapshot) } : {}),
      },
    });
    if (result.count === 0) throw new NotFoundError('Saved encounter not found');
    const updated = await prisma.savedEncounter.findUnique({ where: { id: encounterId } });
    res.json(updated);
  } catch (e) { next(e); }
});

savedEncountersRouter.delete('/:encounterId', async (req, res, next) => {
  try {
    const partyId = requireUuidParam(req, 'id');
    const encounterId = requireUuidParam(req, 'encounterId');
    const userId = req.user!.sub;
    await assertEncounterManager(partyId, userId);
    const result = await prisma.savedEncounter.deleteMany({
      where: { id: encounterId, partyId, gmUserId: userId },
    });
    if (result.count === 0) throw new NotFoundError('Saved encounter not found');
    res.status(204).end();
  } catch (e) { next(e); }
});