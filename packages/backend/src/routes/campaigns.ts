import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth, requireVerified);

const campaignSchema = z.object({
  partyId: z.string().uuid(),
  title: z.string().min(1).max(200),
  notes: z.string().max(50000).optional(),
  sessionLog: z.unknown().optional(),
});

async function assertPartyMember(partyId: string, userId: string): Promise<void> {
  const ok = await prisma.party.findFirst({
    where: {
      id: partyId,
      OR: [
        { createdById: userId },
        { members: { some: { character: { userId } } } },
      ],
    },
    select: { id: true },
  });
  if (!ok) throw new ForbiddenError('Not a member of that party');
}

campaignsRouter.get('/', async (req, res, next) => {
  try {
    const partyId = z.string().uuid().parse(req.query.partyId);
    await assertPartyMember(partyId, req.user!.sub);
    const list = await prisma.campaign.findMany({ where: { partyId }, orderBy: { updatedAt: 'desc' } });
    res.json(list);
  } catch (e) { next(e); }
});

campaignsRouter.post('/', async (req, res, next) => {
  try {
    const body = campaignSchema.parse(req.body);
    await assertPartyMember(body.partyId, req.user!.sub);
    const created = await prisma.campaign.create({ data: body as never });
    res.status(201).json(created);
  } catch (e) { next(e); }
});

campaignsRouter.put('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const body = campaignSchema.partial().parse(req.body);
    const existing = await prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Campaign not found');
    await assertPartyMember(existing.partyId, req.user!.sub);
    const updated = await prisma.campaign.update({
      where: { id },
      data: body as never,
    });
    res.json(updated);
  } catch (e) { next(e); }
});

campaignsRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const existing = await prisma.campaign.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Campaign not found');
    await assertPartyMember(existing.partyId, req.user!.sub);
    await prisma.campaign.delete({ where: { id } });
    res.status(204).end();
  } catch (e) { next(e); }
});
