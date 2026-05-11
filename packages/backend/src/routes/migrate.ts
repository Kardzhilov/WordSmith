import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';
import { runDriveMigration } from '../services/migrationService.js';
import { ConflictError } from '../lib/errors.js';

export const migrateRouter = Router();
migrateRouter.use(requireAuth);

const migrateSchema = z.object({
  googleAccessToken: z.string().min(1),
});

migrateRouter.post('/', async (req, res, next) => {
  try {
    const { googleAccessToken } = migrateSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
      return;
    }
    const existingJob = await prisma.migrationJob.findFirst({
      where: { userId: user.id, status: 'COMPLETE' },
    });
    if (existingJob) {
      throw new ConflictError('Migration has already been completed for this account');
    }
    const result = await runDriveMigration(user.id, googleAccessToken);
    res.json({ status: 'COMPLETE', ...result });
  } catch (e) {
    next(e);
  }
});

migrateRouter.get('/jobs', async (req, res, next) => {
  try {
    const jobs = await prisma.migrationJob.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    res.json(jobs);
  } catch (e) { next(e); }
});
