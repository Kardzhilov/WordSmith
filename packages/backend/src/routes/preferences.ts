import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { prisma } from '../lib/prisma.js';

export const preferencesRouter = Router();
preferencesRouter.use(requireAuth, requireVerified);

const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

const prefsSchema = z.object({
  theme: z.enum(['light', 'dark', 'custom']).nullable().optional(),
  fontSize: z.enum(['small', 'medium', 'large']).nullable().optional(),
  fontFamily: z.enum(['default', 'dyslexic']).nullable().optional(),
  menuStyle: z.number().int().min(0).max(10).nullable().optional(),
  notificationsEnabled: z.boolean().optional(),
  autoSave: z.boolean().optional(),
  customThemeBase: z.enum(['light', 'dark']).nullable().optional(),
  customPrimary: z.string().regex(hexColorRegex, 'Must be a valid hex color').nullable().optional(),
  customSecondary: z.string().regex(hexColorRegex, 'Must be a valid hex color').nullable().optional(),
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
