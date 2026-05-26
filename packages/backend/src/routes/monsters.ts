import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../lib/errors.js';

export const monstersRouter = Router();
monstersRouter.use(requireAuth, requireVerified);

const monsterSchema = z.object({
  name: z.string().min(1).max(120),
  rank: z.string().min(1).max(40),
  data: z.unknown(),
});

monstersRouter.get('/custom', async (req, res, next) => {
  try {
    const list = await prisma.customMonster.findMany({
      where: { userId: req.user!.sub },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(list);
  } catch (e) { next(e); }
});

monstersRouter.post('/custom', async (req, res, next) => {
  try {
    const body = monsterSchema.parse(req.body);
    const monster = await prisma.customMonster.create({
      data: { ...body, userId: req.user!.sub } as never,
    });
    res.status(201).json(monster);
  } catch (e) { next(e); }
});

monstersRouter.put('/custom/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const body = monsterSchema.partial().parse(req.body);
    const result = await prisma.customMonster.updateMany({
      where: { id, userId: req.user!.sub },
      data: body as never,
    });
    if (result.count === 0) throw new NotFoundError('Monster not found');
    const updated = await prisma.customMonster.findUnique({ where: { id } });
    res.json(updated);
  } catch (e) { next(e); }
});

monstersRouter.delete('/custom/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const result = await prisma.customMonster.deleteMany({
      where: { id, userId: req.user!.sub },
    });
    if (result.count === 0) throw new NotFoundError('Monster not found');
    res.status(204).end();
  } catch (e) { next(e); }
});
