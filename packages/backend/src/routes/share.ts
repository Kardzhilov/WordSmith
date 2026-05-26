import { Router } from 'express';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../lib/errors.js';

function generateShareToken(): string {
  return `wS_${randomBytes(8).toString('base64url')}`;
}

// ---- Authenticated mounts (share + linked) ----
export const shareRouter = Router();

// Public lookup BEFORE auth gate
shareRouter.get('/:token', async (req, res, next) => {
  try {
    const shared = await prisma.sharedStats.findUnique({
      where: { shareToken: String(req.params.token) },
      include: { character: { select: { name: true } } },
    });
    if (!shared) throw new NotFoundError('Share token not found');
    res.json({
      shareToken: shared.shareToken,
      characterName: shared.character.name,
      stats: shared.stats,
      lastUpdated: shared.lastUpdated,
    });
  } catch (e) { next(e); }
});

shareRouter.use(requireAuth, requireVerified);

const enableSchema = z.object({ stats: z.unknown() });

shareRouter.post('/:charId', async (req, res, next) => {
  try {
    const charId = requireUuidParam(req, 'charId');
    const { stats } = enableSchema.parse(req.body);
    const character = await prisma.character.findFirst({
      where: { id: charId, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');
    const existing = await prisma.sharedStats.findUnique({ where: { characterId: character.id } });
    const shareToken = existing?.shareToken ?? generateShareToken();
    const result = await prisma.sharedStats.upsert({
      where: { characterId: character.id },
      create: { characterId: character.id, shareToken, stats: stats as never },
      update: { stats: stats as never },
    });
    res.json(result);
  } catch (e) { next(e); }
});

shareRouter.delete('/:charId', async (req, res, next) => {
  try {
    const charId = requireUuidParam(req, 'charId');
    const character = await prisma.character.findFirst({
      where: { id: charId, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');
    await prisma.sharedStats.deleteMany({ where: { characterId: character.id } });
    res.status(204).end();
  } catch (e) { next(e); }
});

// ---- Linked characters (GM-side) ----
export const linkedCharactersRouter = Router();
linkedCharactersRouter.use(requireAuth, requireVerified);

const linkSchema = z.object({ shareToken: z.string().min(1) });

linkedCharactersRouter.get('/', async (req, res, next) => {
  try {
    const list = await prisma.linkedCharacter.findMany({
      where: { gmUserId: req.user!.sub },
      orderBy: { lastFetched: 'desc' },
    });
    res.json(list);
  } catch (e) { next(e); }
});

linkedCharactersRouter.post('/', async (req, res, next) => {
  try {
    const { shareToken } = linkSchema.parse(req.body);
    const shared = await prisma.sharedStats.findUnique({
      where: { shareToken },
      include: { character: { select: { name: true } } },
    });
    if (!shared) throw new NotFoundError('Share token not found');
    const linked = await prisma.linkedCharacter.upsert({
      where: { gmUserId_shareToken: { gmUserId: req.user!.sub, shareToken } },
      create: {
        gmUserId: req.user!.sub,
        shareToken,
        characterName: shared.character.name,
        cachedStats: shared.stats as never,
      },
      update: { cachedStats: shared.stats as never, lastFetched: new Date() },
    });
    res.status(201).json(linked);
  } catch (e) { next(e); }
});

linkedCharactersRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const result = await prisma.linkedCharacter.deleteMany({
      where: { id, gmUserId: req.user!.sub },
    });
    if (result.count === 0) throw new NotFoundError('Link not found');
    res.status(204).end();
  } catch (e) { next(e); }
});

linkedCharactersRouter.post('/:id/refresh', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const linked = await prisma.linkedCharacter.findFirst({
      where: { id, gmUserId: req.user!.sub },
    });
    if (!linked) throw new NotFoundError('Link not found');
    const shared = await prisma.sharedStats.findUnique({ where: { shareToken: linked.shareToken } });
    if (!shared) {
      await prisma.linkedCharacter.update({
        where: { id: linked.id },
        data: { status: 'revoked', lastFetched: new Date() },
      });
      res.status(410).json({ error: { code: 'SHARE_REVOKED', message: 'Share has been revoked' } });
      return;
    }
    const updated = await prisma.linkedCharacter.update({
      where: { id: linked.id },
      data: { cachedStats: shared.stats as never, status: 'linked', lastFetched: new Date() },
    });
    res.json(updated);
  } catch (e) { next(e); }
});
