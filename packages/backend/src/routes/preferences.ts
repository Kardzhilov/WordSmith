import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

export const preferencesRouter = Router();
preferencesRouter.use(requireAuth, requireVerified);

const prefsSchema = z.object({
  theme: z.string().nullable().optional(),
  fontSize: z.string().nullable().optional(),
  fontFamily: z.string().nullable().optional(),
  menuStyle: z.number().int().nullable().optional(),
  notificationsEnabled: z.boolean().optional(),
  autoSave: z.boolean().optional(),
  customThemeBase: z.string().nullable().optional(),
  customPrimary: z.string().nullable().optional(),
  customSecondary: z.string().nullable().optional(),
  showPortrait: z.boolean().optional(),
  customSettings: z.unknown().optional(),
});

preferencesRouter.get('/', async (req, res, next) => {
  try {
    const prefs = await prisma.userPreferences.findUnique({
      where: { userId: req.user!.sub },
    });
    res.json(prefs ?? {});
  } catch (e) { next(e); }
});

preferencesRouter.put('/', async (req, res, next) => {
  try {
    const body = prefsSchema.parse(req.body);
    const result = await prisma.userPreferences.upsert({
      where: { userId: req.user!.sub },
      create: { userId: req.user!.sub, ...body } as never,
      update: body as never,
    });
    res.json(result);
  } catch (e) { next(e); }
});
