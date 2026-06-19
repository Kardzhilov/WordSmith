import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import type { GmEncounter } from '@wordsmith/shared';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { assertEncounterManager, isEncounterManager } from '../lib/partyAuth.js';
import { adaptStoredEncounter, groupCharactersByParty, type PartyMemberLite } from '../lib/gmEncounters.js';
import { prisma } from '../lib/prisma.js';

export const gmEncountersRouter = Router();
gmEncountersRouter.use(requireAuth, requireVerified);

// 'draw' is the simulator's no-winner sentinel; reserve it so a team id can never collide.
const teamIdSchema = z.string().min(1).max(60).refine((value) => value !== 'draw', {
  message: 'Team id "draw" is reserved',
});

const teamSchema = z.object({
  id: teamIdSchema,
  label: z.string().min(1).max(80),
  isHostileToAll: z.boolean().optional(),
});

const staticMonsterTemplateSchema = z.object({
  kind: z.literal('staticMonster'),
  rank: z.string().min(1).max(40),
  name: z.string().min(1).max(120),
  quantity: z.number().int().min(1).max(100),
  sourceFile: z.string().min(1).max(240).optional(),
  team: teamIdSchema,
});

const customMonsterTemplateSchema = z.object({
  kind: z.literal('customMonster'),
  customMonsterId: z.string().uuid(),
  rank: z.string().min(1).max(40),
  name: z.string().min(1).max(120),
  quantity: z.number().int().min(1).max(100),
  snapshot: z.unknown().optional(),
  team: teamIdSchema,
});

const partyCharacterTemplateSchema = z.object({
  kind: z.literal('partyCharacter'),
  characterId: z.string().uuid(),
  nameSnapshot: z.string().min(1).max(120),
  partyId: z.string().uuid(),
  team: teamIdSchema,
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

const gmEncounterBaseSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).nullable().optional(),
  teams: z.array(teamSchema).min(1).max(40),
  participantTemplates: z.array(participantTemplateSchema).min(1).max(200),
  difficultySnapshot: difficultySnapshotSchema.nullable().optional(),
});

const enforceTeamsCrossCheck = (
  teams: Array<{ id: string }> | undefined,
  templates: Array<{ team: string }> | undefined,
  ctx: z.RefinementCtx,
): void => {
  if (!teams || !templates) return;
  const teamIds = new Set(teams.map((team) => team.id));
  if (teamIds.size !== teams.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['teams'], message: 'Team ids must be unique' });
  }
  templates.forEach((template, index) => {
    if (!teamIds.has(template.team)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['participantTemplates', index, 'team'],
        message: `Team "${template.team}" is not declared in teams`,
      });
    }
  });
};

const gmEncounterSchema = gmEncounterBaseSchema.superRefine((body, ctx) => {
  enforceTeamsCrossCheck(body.teams, body.participantTemplates, ctx);
});

const gmEncounterUpdateSchema = gmEncounterBaseSchema.partial().superRefine((body, ctx) => {
  enforceTeamsCrossCheck(body.teams, body.participantTemplates, ctx);
});

type ParticipantTemplateInput = z.infer<typeof participantTemplateSchema>;

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

/** Throws if any template references a team id not present in the declared teams. Legacy templates without a team are ignored. */
function assertTemplatesCoveredByTeams(teams: unknown, templates: unknown): void {
  const teamIds = new Set((Array.isArray(teams) ? teams : []).map((team) => (team as { id?: string }).id));
  for (const template of (Array.isArray(templates) ? templates : [])) {
    const team = (template as { team?: string }).team;
    if (team !== undefined && !teamIds.has(team)) {
      throw new BadRequestError(`Team "${team}" is not declared in teams`);
    }
  }
}

/** Authorize every referenced party and validate character membership + custom monster ownership. */
async function authorizeAndValidate(
  templates: ParticipantTemplateInput[],
  userId: string,
): Promise<void> {
  const charactersByParty = groupCharactersByParty(templates);

  for (const [partyId, characterIds] of charactersByParty) {
    await assertEncounterManager(partyId, userId);
    const matching = await prisma.partyMember.count({
      where: { partyId, characterId: { in: characterIds } },
    });
    if (matching !== characterIds.length) {
      throw new BadRequestError('Party character templates must belong to the referenced party');
    }
  }

  const customMonsterIds = templates
    .filter((template): template is Extract<ParticipantTemplateInput, { kind: 'customMonster' }> => template.kind === 'customMonster')
    .map((template) => template.customMonsterId);
  if (customMonsterIds.length > 0) {
    const matching = await prisma.customMonster.count({
      where: { userId, id: { in: customMonsterIds } },
    });
    if (matching !== new Set(customMonsterIds).size) {
      throw new BadRequestError('Custom monster templates must belong to the caller');
    }
  }
}

type StoredRow = {
  id: string;
  gmUserId: string;
  partyId: string | null;
  name: string;
  description: string | null;
  teams: Prisma.JsonValue;
  participantTemplates: Prisma.JsonValue;
  difficultySnapshot: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
};

const isLegacyRow = (row: StoredRow): boolean => (
  Array.isArray(row.teams) && row.teams.length === 0 && row.partyId !== null
);

/**
 * Batch-load current members for the legacy rows' parties (avoids N+1 on list).
 * Members are only exposed for parties the caller still manages (re-validated on read).
 */
async function loadMembersForLegacyRows(rows: StoredRow[], userId: string): Promise<Map<string, PartyMemberLite[]>> {
  const legacyPartyIds = [...new Set(rows.filter(isLegacyRow).map((row) => row.partyId as string))];
  const map = new Map<string, PartyMemberLite[]>();
  if (legacyPartyIds.length === 0) return map;
  const managedPartyIds: string[] = [];
  for (const partyId of legacyPartyIds) {
    if (await isEncounterManager(partyId, userId)) managedPartyIds.push(partyId);
  }
  if (managedPartyIds.length === 0) return map;
  const members = await prisma.partyMember.findMany({
    where: { partyId: { in: managedPartyIds } },
    select: { partyId: true, characterId: true, character: { select: { name: true } } },
  });
  for (const member of members) {
    const list = map.get(member.partyId) ?? [];
    list.push({ characterId: member.characterId, name: member.character.name });
    map.set(member.partyId, list);
  }
  return map;
}

function serialize(row: StoredRow, membersByPartyId: Map<string, PartyMemberLite[]>): GmEncounter {
  const adapted = adaptStoredEncounter(
    { partyId: row.partyId, teams: row.teams, participantTemplates: row.participantTemplates },
    membersByPartyId,
  );
  return {
    id: row.id,
    gmUserId: row.gmUserId,
    partyId: row.partyId,
    name: row.name,
    description: row.description,
    teams: adapted.teams,
    participantTemplates: adapted.participantTemplates,
    difficultySnapshot: (row.difficultySnapshot as GmEncounter['difficultySnapshot']) ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

gmEncountersRouter.get('/', async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const rows = await prisma.savedEncounter.findMany({
      where: { gmUserId: userId },
      orderBy: { updatedAt: 'desc' },
    });
    const members = await loadMembersForLegacyRows(rows as StoredRow[], userId);
    res.json((rows as StoredRow[]).map((row) => serialize(row, members)));
  } catch (e) { next(e); }
});

gmEncountersRouter.get('/:encounterId', async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const encounterId = requireUuidParam(req, 'encounterId');
    const row = await prisma.savedEncounter.findFirst({ where: { id: encounterId, gmUserId: userId } });
    if (!row) throw new NotFoundError('Encounter not found');
    const members = await loadMembersForLegacyRows([row as StoredRow], userId);
    res.json(serialize(row as StoredRow, members));
  } catch (e) { next(e); }
});

gmEncountersRouter.post('/', async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const body = gmEncounterSchema.parse(req.body);
    await authorizeAndValidate(body.participantTemplates, userId);
    const row = await prisma.savedEncounter.create({
      data: {
        gmUser: { connect: { id: userId } },
        name: body.name,
        description: body.description ?? null,
        teams: toJson(body.teams),
        participantTemplates: toJson(body.participantTemplates),
        difficultySnapshot: body.difficultySnapshot === undefined ? undefined : toJson(body.difficultySnapshot),
      },
    });
    res.status(201).json(serialize(row as StoredRow, new Map()));
  } catch (e) { next(e); }
});

gmEncountersRouter.put('/:encounterId', async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const encounterId = requireUuidParam(req, 'encounterId');
    const body = gmEncounterUpdateSchema.parse(req.body);
    const existing = await prisma.savedEncounter.findFirst({ where: { id: encounterId, gmUserId: userId } });
    if (!existing) throw new NotFoundError('Encounter not found');
    if (body.participantTemplates) {
      await authorizeAndValidate(body.participantTemplates, userId);
    }
    if (body.teams !== undefined || body.participantTemplates !== undefined) {
      const effectiveTeams = body.teams ?? (existing as StoredRow).teams;
      const effectiveTemplates = body.participantTemplates ?? (existing as StoredRow).participantTemplates;
      assertTemplatesCoveredByTeams(effectiveTeams, effectiveTemplates);
    }
    await prisma.savedEncounter.update({
      where: { id: encounterId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.teams !== undefined ? { teams: toJson(body.teams) } : {}),
        ...(body.participantTemplates !== undefined ? { participantTemplates: toJson(body.participantTemplates) } : {}),
        ...(body.difficultySnapshot !== undefined ? { difficultySnapshot: toJson(body.difficultySnapshot) } : {}),
      },
    });
    const updated = await prisma.savedEncounter.findUnique({ where: { id: encounterId } });
    const members = await loadMembersForLegacyRows([updated as StoredRow], userId);
    res.json(serialize(updated as StoredRow, members));
  } catch (e) { next(e); }
});

gmEncountersRouter.delete('/:encounterId', async (req, res, next) => {
  try {
    const userId = req.user!.sub;
    const encounterId = requireUuidParam(req, 'encounterId');
    const result = await prisma.savedEncounter.deleteMany({ where: { id: encounterId, gmUserId: userId } });
    if (result.count === 0) throw new NotFoundError('Encounter not found');
    res.status(204).end();
  } catch (e) { next(e); }
});
