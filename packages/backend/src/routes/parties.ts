import { Router } from 'express';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { ForbiddenError, NotFoundError, BadRequestError } from '../lib/errors.js';

export const partiesRouter = Router();
partiesRouter.use(requireAuth, requireVerified);

// Validate UUID format on all :id, :characterId, :qid, :lid params early
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-7][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
for (const paramName of ['id', 'characterId', 'qid', 'lid']) {
  partiesRouter.param(paramName, (_req, res, next, value) => {
    if (!UUID_RE.test(value)) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: `Invalid ${paramName} format` } });
      return;
    }
    next();
  });
}

const partyCreateSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  rank: z.string().max(40).optional(),
  characterId: z.string().uuid().optional(),
});

const partyUpdateSchema = partyCreateSchema.partial().extend({
  credits: z.number().int().optional(),
  notes: z.string().max(20000).nullable().optional(),
  questsCompleted: z.number().int().optional(),
  rankProgress: z.number().int().optional(),
});

const questSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  status: z.enum(['ACTIVE', 'COMPLETED', 'FAILED', 'ABANDONED']).default('ACTIVE'),
  rank: z.string().max(40).optional(),
  reward: z.string().max(2000).optional(),
  notes: z.string().max(5000).optional(),
  points: z.number().int().default(0),
});

const lootSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  quantity: z.number().int().min(1).default(1),
  holderCharacterId: z.string().uuid().nullable().optional(),
});

const joinSchema = z.object({
  inviteCode: z.string().min(4).max(64),
  characterId: z.string().uuid(),
});

function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-_+=';
  const bytes = randomBytes(32);
  return Array.from(bytes).map(b => chars[b % chars.length]).join('');
}

async function assertMember(partyId: string, userId: string): Promise<void> {
  const ok = await prisma.party.findFirst({
    where: {
      id: partyId,
      OR: [
        { createdById: userId },
        { members: { some: { character: { userId } } } },
        { gmObservers: { some: { userId } } },
      ],
    },
    select: { id: true },
  });
  if (!ok) throw new NotFoundError('Party not found');
}

async function assertCreator(partyId: string, userId: string): Promise<void> {
  const ok = await prisma.party.findFirst({
    where: { id: partyId, createdById: userId },
    select: { id: true },
  });
  if (!ok) throw new ForbiddenError('Only the party creator can do that');
}

async function assertCreatorOrAdmin(partyId: string, userId: string): Promise<void> {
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
  const isAdmin = party.members.some(m => m.role === 'admin' || m.role === 'gm');
  const isGmObserver = party.gmObservers.length > 0;
  if (!isCreator && !isAdmin && !isGmObserver) throw new ForbiddenError('Only the party creator or an admin can do that');
}

partiesRouter.post('/', async (req, res, next) => {
  try {
    const { characterId, ...partyFields } = partyCreateSchema.parse(req.body);
    const party = await prisma.party.create({
      data: { ...partyFields, rank: partyFields.rank ?? 'F', inviteCode: generateInviteCode(), createdById: req.user!.sub },
    });
    // Auto-join creator's character as GM role
    if (characterId) {
      const character = await prisma.character.findFirst({
        where: { id: characterId, userId: req.user!.sub },
        select: { id: true },
      });
      if (character) {
        await prisma.partyMember.create({
          data: { partyId: party.id, characterId: character.id, role: 'admin' },
        });
      }
    }
    const full = await prisma.party.findUnique({
      where: { id: party.id },
      include: { members: { include: { character: true } }, gmObservers: { include: { user: { select: { id: true, displayName: true, email: true } } } }, quests: true, loot: true },
    });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

partiesRouter.get('/', async (req, res, next) => {
  try {
    const userChars = await prisma.character.findMany({
      where: { userId: req.user!.sub },
      select: { id: true },
    });
    const charIds = userChars.map(c => c.id);
    const parties = await prisma.party.findMany({
      where: {
        OR: [
          { createdById: req.user!.sub },
          { members: { some: { characterId: { in: charIds } } } },
          { gmObservers: { some: { userId: req.user!.sub } } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(parties);
  } catch (e) { next(e); }
});

partiesRouter.get('/:id', async (req, res, next) => {
  try {
    await assertMember(req.params.id, req.user!.sub);
    const party = await prisma.party.findUnique({
      where: { id: req.params.id },
      include: {
        members: { include: { character: true } },
        gmObservers: { include: { user: { select: { id: true, displayName: true, email: true } } } },
        quests: true,
        loot: true,
        campaigns: true,
      },
    });
    res.json(party);
  } catch (e) { next(e); }
});

partiesRouter.put('/:id', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    const body = partyUpdateSchema.parse(req.body);
    const updated = await prisma.party.update({
      where: { id: req.params.id },
      data: body,
    });
    res.json(updated);
  } catch (e) { next(e); }
});

// Update party credits — any member can add/spend credits
partiesRouter.patch('/:id/credits', async (req, res, next) => {
  try {
    await assertMember(req.params.id, req.user!.sub);
    const { credits } = z.object({ credits: z.number().int().min(0) }).parse(req.body);
    const updated = await prisma.party.update({
      where: { id: req.params.id },
      data: { credits },
    });
    res.json(updated);
  } catch (e) { next(e); }
});

partiesRouter.delete('/:id', async (req, res, next) => {
  try {
    await assertCreator(req.params.id, req.user!.sub);
    await prisma.party.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});

// Update a member's role — only the party creator can do this
partiesRouter.patch('/:id/members/:characterId/role', async (req, res, next) => {
  try {
    await assertCreator(req.params.id, req.user!.sub);
    const { role } = z.object({ role: z.enum(['standard', 'admin', 'gm']) }).parse(req.body);
    const updated = await prisma.partyMember.updateMany({
      where: { partyId: req.params.id, characterId: req.params.characterId },
      data: { role },
    });
    if (updated.count === 0) throw new NotFoundError('Member not found');
    res.json({ characterId: req.params.characterId, role });
  } catch (e) { next(e); }
});

// Join a party by invite code alone (no party ID required from the user)
partiesRouter.post('/join-by-code', async (req, res, next) => {
  try {
    const body = z.object({
      inviteCode: z.string().min(4).max(40),
      characterId: z.string().uuid(),
    }).parse(req.body);
    const party = await prisma.party.findFirst({ where: { inviteCode: body.inviteCode } });
    if (!party) throw new BadRequestError('Invalid invite code');
    const character = await prisma.character.findFirst({
      where: { id: body.characterId, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');
    await prisma.partyMember.upsert({
      where: { partyId_characterId: { partyId: party.id, characterId: character.id } },
      create: { partyId: party.id, characterId: character.id, role: 'standard' },
      update: {},
    });
    // Return the full party so the caller can store the party ID
    const full = await prisma.party.findUnique({
      where: { id: party.id },
      include: { members: { include: { character: true } }, gmObservers: { include: { user: { select: { id: true, displayName: true, email: true } } } }, quests: true, loot: true },
    });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

partiesRouter.post('/:id/join', async (req, res, next) => {
  try {
    const body = joinSchema.parse(req.body);
    const party = await prisma.party.findUnique({ where: { id: req.params.id } });
    if (!party || party.inviteCode !== body.inviteCode) {
      throw new BadRequestError('Invalid invite code');
    }
    const character = await prisma.character.findFirst({
      where: { id: body.characterId, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');
    const member = await prisma.partyMember.upsert({
      where: { partyId_characterId: { partyId: party.id, characterId: character.id } },
      create: { partyId: party.id, characterId: character.id, role: 'standard' },
      update: {},
    });
    res.status(201).json(member);
  } catch (e) { next(e); }
});

partiesRouter.post('/:id/leave', async (req, res, next) => {
  try {
    const { characterId } = z.object({ characterId: z.string().uuid() }).parse(req.body);
    const character = await prisma.character.findFirst({
      where: { id: characterId, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');
    await prisma.partyMember.deleteMany({
      where: { partyId: req.params.id, characterId },
    });
    res.status(204).end();
  } catch (e) { next(e); }
});

// Join a party as a GM observer (no character needed)
partiesRouter.post('/join-as-gm', async (req, res, next) => {
  try {
    const { inviteCode } = z.object({ inviteCode: z.string().min(4).max(64) }).parse(req.body);
    const party = await prisma.party.findFirst({ where: { inviteCode } });
    if (!party) throw new BadRequestError('Invalid invite code');
    await prisma.partyGmObserver.upsert({
      where: { partyId_userId: { partyId: party.id, userId: req.user!.sub } },
      create: { partyId: party.id, userId: req.user!.sub },
      update: {},
    });
    const full = await prisma.party.findUnique({
      where: { id: party.id },
      include: {
        members: { include: { character: true } },
        gmObservers: { include: { user: { select: { id: true, displayName: true, email: true } } } },
        quests: true,
        loot: true,
      },
    });
    res.status(201).json(full);
  } catch (e) { next(e); }
});

// Leave a party as a GM observer
partiesRouter.post('/:id/leave-as-gm', async (req, res, next) => {
  try {
    await prisma.partyGmObserver.deleteMany({
      where: { partyId: req.params.id, userId: req.user!.sub },
    });
    res.status(204).end();
  } catch (e) { next(e); }
});

// Kick a character-based member (admin+ only) — auto-regenerates invite code
partiesRouter.delete('/:id/members/:characterId', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    // Prevent kicking the party creator
    const party = await prisma.party.findUnique({ where: { id: req.params.id }, select: { createdById: true } });
    if (!party) throw new NotFoundError('Party not found');
    const targetChar = await prisma.character.findUnique({ where: { id: req.params.characterId }, select: { userId: true } });
    if (targetChar && targetChar.userId === party.createdById) {
      throw new ForbiddenError('Cannot kick the party creator. Transfer ownership first.');
    }
    const { count } = await prisma.partyMember.deleteMany({
      where: { partyId: req.params.id, characterId: req.params.characterId },
    });
    if (count === 0) throw new NotFoundError('Member not found');
    // Regenerate invite code to prevent kicked member from rejoining immediately
    const newInviteCode = generateInviteCode();
    await prisma.party.update({
      where: { id: req.params.id },
      data: { inviteCode: newInviteCode },
    });
    res.json({ characterId: req.params.characterId, newInviteCode });
  } catch (e) { next(e); }
});

// Transfer party ownership to another member (creator only)
partiesRouter.post('/:id/transfer-ownership', async (req, res, next) => {
  try {
    await assertCreator(req.params.id, req.user!.sub);
    const { characterId } = z.object({ characterId: z.string().uuid() }).parse(req.body);
    // Verify target character is a member of this party
    const member = await prisma.partyMember.findFirst({
      where: { partyId: req.params.id, characterId },
      include: { character: { select: { userId: true } } },
    });
    if (!member) throw new NotFoundError('Target character is not a member of this party');
    if (member.character.userId === req.user!.sub) throw new BadRequestError('You are already the owner');
    // Update party owner and elevate new owner's role to admin
    await prisma.$transaction([
      prisma.party.update({ where: { id: req.params.id }, data: { createdById: member.character.userId } }),
      prisma.partyMember.updateMany({ where: { partyId: req.params.id, characterId }, data: { role: 'admin' } }),
    ]);
    res.json({ newOwnerId: member.character.userId, characterId });
  } catch (e) { next(e); }
});

// Regenerate invite code (admin+ only)
partiesRouter.post('/:id/regenerate-invite', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    const newInviteCode = generateInviteCode();
    const updated = await prisma.party.update({
      where: { id: req.params.id },
      data: { inviteCode: newInviteCode },
    });
    res.json({ inviteCode: updated.inviteCode });
  } catch (e) { next(e); }
});

// Quests
partiesRouter.post('/:id/quests', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    const body = questSchema.parse(req.body);
    const quest = await prisma.quest.create({ data: { ...body, partyId: req.params.id } });
    res.status(201).json(quest);
  } catch (e) { next(e); }
});

partiesRouter.put('/:id/quests/:qid', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    const body = questSchema.partial().parse(req.body);
    const result = await prisma.quest.updateMany({
      where: { id: req.params.qid, partyId: req.params.id },
      data: body,
    });
    if (result.count === 0) throw new NotFoundError('Quest not found');
    const updated = await prisma.quest.findUnique({ where: { id: req.params.qid } });
    res.json(updated);
  } catch (e) { next(e); }
});

partiesRouter.delete('/:id/quests/:qid', async (req, res, next) => {
  try {
    await assertCreatorOrAdmin(req.params.id, req.user!.sub);
    const result = await prisma.quest.deleteMany({
      where: { id: req.params.qid, partyId: req.params.id },
    });
    if (result.count === 0) throw new NotFoundError('Quest not found');
    res.status(204).end();
  } catch (e) { next(e); }
});

// Loot
partiesRouter.post('/:id/loot', async (req, res, next) => {
  try {
    await assertMember(req.params.id, req.user!.sub);
    const body = lootSchema.parse(req.body);
    const loot = await prisma.partyLoot.create({ data: { ...body, partyId: req.params.id } });
    res.status(201).json(loot);
  } catch (e) { next(e); }
});

partiesRouter.put('/:id/loot/:lid', async (req, res, next) => {
  try {
    await assertMember(req.params.id, req.user!.sub);
    const body = lootSchema.partial().parse(req.body);
    const result = await prisma.partyLoot.updateMany({
      where: { id: req.params.lid, partyId: req.params.id },
      data: body,
    });
    if (result.count === 0) throw new NotFoundError('Loot item not found');
    const updated = await prisma.partyLoot.findUnique({ where: { id: req.params.lid } });
    res.json(updated);
  } catch (e) { next(e); }
});

partiesRouter.delete('/:id/loot/:lid', async (req, res, next) => {
  try {
    await assertMember(req.params.id, req.user!.sub);
    const result = await prisma.partyLoot.deleteMany({
      where: { id: req.params.lid, partyId: req.params.id },
    });
    if (result.count === 0) throw new NotFoundError('Loot item not found');
    res.status(204).end();
  } catch (e) { next(e); }
});
