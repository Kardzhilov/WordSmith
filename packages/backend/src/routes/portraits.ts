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

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // F#3: 10 MB per upload
const MAX_PORTRAIT_DIMENSION = 4096;
const MAX_TOTAL_PORTRAIT_BYTES = 200 * 1024 * 1024; // 200 MB per-user storage cap

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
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

    // Validate actual image bytes (magic-bytes + dimensions) before persisting.
    let metadata;
    try {
      metadata = await sharp(req.file.buffer).metadata();
    } catch {
      throw new BadRequestError('Uploaded file is not a valid image');
    }
    if (!metadata.format || !['png', 'jpeg', 'webp'].includes(metadata.format)) {
      throw new BadRequestError('Image format does not match the declared MIME type');
    }
    if (
      (metadata.width ?? 0) > MAX_PORTRAIT_DIMENSION ||
      (metadata.height ?? 0) > MAX_PORTRAIT_DIMENSION
    ) {
      throw new BadRequestError(
        `Image dimensions exceed ${MAX_PORTRAIT_DIMENSION}px on a side`,
      );
    }

    const dir = getEnv().PORTRAIT_STORAGE_DIR;
    await ensureDir(dir);
    const filename = `${character.id}.webp`;
    const target = path.join(dir, filename);

    // Enforce a per-user storage quota across all of this user's portraits.
    const userCharacters = await prisma.character.findMany({
      where: { userId: req.user!.sub, portraitFile: { not: null } },
      select: { id: true, portraitFile: true },
    });
    let totalBytes = 0;
    for (const c of userCharacters) {
      if (!c.portraitFile) continue;
      // Skip the file we're about to overwrite — its old bytes won't count.
      if (c.id === character.id) continue;
      try {
        const stat = await fs.stat(path.join(dir, c.portraitFile));
        totalBytes += stat.size;
      } catch {
        // Missing files on disk just don't add to the tally.
      }
    }

    const buffer = await sharp(req.file.buffer)
      .resize({ width: 1024, withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();

    if (totalBytes + buffer.byteLength > MAX_TOTAL_PORTRAIT_BYTES) {
      throw new BadRequestError(
        'Storage quota exceeded — delete an existing portrait to free space.',
      );
    }

    await fs.writeFile(target, buffer);

    await prisma.character.update({
      where: { id: character.id },
      data: { portraitFile: filename },
    });
    res.status(201).json({ portraitFile: filename });
  } catch (e) { next(e); }
});
