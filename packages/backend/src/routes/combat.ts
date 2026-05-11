import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

export const combatRouter = Router();
combatRouter.use(requireAuth, requireVerified);

const combatSchema = z.object({
  round: z.number().int().min(1).default(1),
  currentParticipantId: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  participants: z.array(z.unknown()).default([]),
});

combatRouter.get('/', async (req, res, next) => {
  try {
    const session = await prisma.combatSession.findUnique({
      where: { userId: req.user!.sub },
    });
    res.json(session ?? null);
  } catch (e) { next(e); }
});

combatRouter.post('/', async (req, res, next) => {
  try {
    const body = combatSchema.parse(req.body);
    const session = await prisma.combatSession.upsert({
      where: { userId: req.user!.sub },
      create: { userId: req.user!.sub, ...body } as never,
      update: body as never,
    });
    res.json(session);
  } catch (e) { next(e); }
});

combatRouter.delete('/', async (req, res, next) => {
  try {
    await prisma.combatSession.deleteMany({ where: { userId: req.user!.sub } });
    res.status(204).end();
  } catch (e) { next(e); }
});
