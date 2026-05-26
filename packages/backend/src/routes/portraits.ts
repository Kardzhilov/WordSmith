import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import { requireAuth, requireVerified } from '../middleware/auth.js';
import { requireUuidParam } from '../middleware/validateParams.js';
import { prisma } from '../lib/prisma.js';
import { getEnv } from '../config/env.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

// Public-ish read (still requires auth; ownership check below)
export const portraitsRouter = Router();
portraitsRouter.use(requireAuth, requireVerified);

portraitsRouter.get('/:id', async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    const character = await prisma.character.findFirst({
      where: { id, userId: req.user!.sub },
      select: { portraitFile: true },
    });
    if (!character?.portraitFile) throw new NotFoundError('Portrait not set');
    const file = path.join(getEnv().PORTRAIT_STORAGE_DIR, character.portraitFile);
    res.type('image/webp').sendFile(file);
  } catch (e) { next(e); }
});

// Upload route is mounted under /api/characters/:id/portrait by the
// characters router — but for simplicity expose it here too with the
// canonical path `/api/portraits/:id`.
portraitsRouter.post('/:id', upload.single('file'), async (req, res, next) => {
  try {
    const id = requireUuidParam(req, 'id');
    if (!req.file) throw new BadRequestError('Missing file upload (field name: "file")');
    if (!/^image\/(png|jpeg|webp)$/.test(req.file.mimetype)) {
      throw new BadRequestError('Unsupported image type');
    }
    const character = await prisma.character.findFirst({
      where: { id, userId: req.user!.sub },
      select: { id: true },
    });
    if (!character) throw new NotFoundError('Character not found');

    const dir = getEnv().PORTRAIT_STORAGE_DIR;
    await ensureDir(dir);
    const filename = `${character.id}.webp`;
    const target = path.join(dir, filename);
    await sharp(req.file.buffer).resize({ width: 1024, withoutEnlargement: true }).webp({ quality: 85 }).toFile(target);

    await prisma.character.update({
      where: { id: character.id },
      data: { portraitFile: filename },
    });
    res.status(201).json({ portraitFile: filename });
  } catch (e) { next(e); }
});
