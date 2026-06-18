import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { consumeMail } from './setup.js';

const app = createApp();

const PLAYER = {
  email: 'player-events@example.com',
  password: 'correct-horse-battery',
  displayName: 'Player',
};

async function registerAndVerify(body: { email: string; password: string; displayName: string }) {
  const reg = await request(app).post('/api/auth/register').send(body);
  expect(reg.status).toBe(202);
  const mail = consumeMail();
  expect(mail).toHaveLength(1);
  const token = mail[0].text.split(':')[1];
  const verify = await request(app).post('/api/auth/verify-email').send({ token });
  expect(verify.status).toBe(200);
}

async function login(creds: { email: string; password: string }) {
  const res = await request(app).post('/api/auth/login').send(creds);
  expect(res.status).toBe(200);
  return {
    accessToken: res.body.accessToken as string,
    userId: res.body.user.id as string,
  };
}

async function createPlayerCharacter() {
  await registerAndVerify(PLAYER);
  const player = await login(PLAYER);
  const charRes = await request(app)
    .post('/api/characters')
    .set('Authorization', `Bearer ${player.accessToken}`)
    .send({ name: 'Hero', species: 'Human' });
  expect(charRes.status).toBe(201);
  return { player, charId: charRes.body.id as string };
}

describe('CharacterLevelEvent (Prisma model)', () => {
  it('can persist a level event with snapshot payload for an existing character', async () => {
    const { charId } = await createPlayerCharacter();

    const created = await prisma.characterLevelEvent.create({
      data: {
        characterId: charId,
        sequence: 1,
        kind: 'XP_LEVEL_UP',
        summary: 'Leveled 1 → 2',
        payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
        beforeSnapshot: { level: 1, xp: 3, growth: 0, wordsNum: 3 },
      },
    });

    expect(created.id).toMatch(/[0-9a-f-]{36}/i);
    expect(created.characterId).toBe(charId);
    expect(created.sequence).toBe(1);
    expect(created.kind).toBe('XP_LEVEL_UP');

    const found = await prisma.characterLevelEvent.findMany({ where: { characterId: charId } });
    expect(found).toHaveLength(1);
  });

  it('cascade-deletes events when the parent character is deleted', async () => {
    const { player, charId } = await createPlayerCharacter();

    await prisma.characterLevelEvent.create({
      data: {
        characterId: charId,
        sequence: 1,
        kind: 'WORD_SLOT_CHANGE',
        summary: 'Added word slot',
        payload: {},
        beforeSnapshot: { words: [], wordsNum: 3 },
      },
    });

    const del = await request(app)
      .delete(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`);
    expect(del.status).toBe(204);

    const orphaned = await prisma.characterLevelEvent.findMany({ where: { characterId: charId } });
    expect(orphaned).toHaveLength(0);
  });

  it('enforces unique (characterId, sequence)', async () => {
    const { charId } = await createPlayerCharacter();

    await prisma.characterLevelEvent.create({
      data: {
        characterId: charId,
        sequence: 1,
        kind: 'XP_LEVEL_UP',
        summary: 'Leveled 1 → 2',
        payload: {},
        beforeSnapshot: {},
      },
    });

    await expect(
      prisma.characterLevelEvent.create({
        data: {
          characterId: charId,
          sequence: 1,
          kind: 'GROWTH_SPEND',
          summary: 'Spent 2 growth on Health',
          payload: {},
          beforeSnapshot: {},
        },
      }),
    ).rejects.toThrow();
  });
});

describe('Level event routes', () => {
  describe('GET /api/characters/:id/level-events', () => {
    it('returns empty array for a character with no events', async () => {
      const { player, charId } = await createPlayerCharacter();

      const res = await request(app)
        .get(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('returns events newest first (sequence DESC)', async () => {
      const { player, charId } = await createPlayerCharacter();

      for (const sequence of [1, 2, 3]) {
        await prisma.characterLevelEvent.create({
          data: {
            characterId: charId,
            sequence,
            kind: 'XP_LEVEL_UP',
            summary: `Leveled ${sequence} → ${sequence + 1}`,
            payload: { fromLevel: sequence, toLevel: sequence + 1 },
            beforeSnapshot: { level: sequence },
          },
        });
      }

      const res = await request(app)
        .get(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.map((e: { sequence: number }) => e.sequence)).toEqual([3, 2, 1]);
    });

    it('rejects requests from a different user with 404', async () => {
      const { charId } = await createPlayerCharacter();
      const intruder = await registerVerifyLogin({
        email: 'intruder-events@example.com',
        password: 'correct-horse-battery',
        displayName: 'Intruder',
      });

      const res = await request(app)
        .get(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${intruder.accessToken}`);

      expect(res.status).toBe(404);
    });

    it('requires auth', async () => {
      const { charId } = await createPlayerCharacter();
      const res = await request(app).get(`/api/characters/${charId}/level-events`);
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/characters/:id/level-events', () => {
    it('persists an event and assigns sequence = max+1', async () => {
      const { player, charId } = await createPlayerCharacter();
      const charRes = await request(app)
        .get(`/api/characters/${charId}`)
        .set('Authorization', `Bearer ${player.accessToken}`);
      const updatedAt = charRes.body.updatedAt as string;

      const first = await request(app)
        .post(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({
          kind: 'XP_LEVEL_UP',
          summary: 'Leveled 1 → 2',
          payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
          beforeSnapshot: { level: 1, xp: 3, growth: 0 },
          characterUpdatedAt: updatedAt,
        });
      expect(first.status).toBe(201);
      expect(first.body.sequence).toBe(1);

      const second = await request(app)
        .post(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({
          kind: 'GROWTH_SPEND',
          summary: 'Spent 2 growth on Health',
          payload: { stat: 'maxHealth', growthSpent: 2 },
          beforeSnapshot: { growth: 8, maxHealth: 13 },
          characterUpdatedAt: updatedAt,
        });
      expect(second.status).toBe(201);
      expect(second.body.sequence).toBe(2);
      expect(second.body.kind).toBe('GROWTH_SPEND');
    });

    it('rejects with 409 when characterUpdatedAt is stale', async () => {
      const { player, charId } = await createPlayerCharacter();
      const stale = new Date(Date.now() - 60_000).toISOString();

      // Bump the character's updatedAt so the stale token mismatches.
      await prisma.character.update({
        where: { id: charId },
        data: { name: 'Hero Renamed' },
      });

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({
          kind: 'WORD_SLOT_CHANGE',
          summary: 'Added word slot',
          payload: {},
          beforeSnapshot: { wordsNum: 3, words: [] },
          characterUpdatedAt: stale,
        });

      expect(res.status).toBe(409);
    });

    it('rejects requests from a different user with 404', async () => {
      const { charId } = await createPlayerCharacter();
      const intruder = await registerVerifyLogin({
        email: 'intruder2-events@example.com',
        password: 'correct-horse-battery',
        displayName: 'Intruder',
      });

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${intruder.accessToken}`)
        .send({
          kind: 'XP_LEVEL_UP',
          summary: 'Leveled 1 → 2',
          payload: {},
          beforeSnapshot: {},
          characterUpdatedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(404);
    });

    it('rejects unknown kind with 400', async () => {
      const { player, charId } = await createPlayerCharacter();
      const res = await request(app)
        .post(`/api/characters/${charId}/level-events`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({
          kind: 'NOT_A_KIND',
          summary: 'bad',
          payload: {},
          beforeSnapshot: {},
          characterUpdatedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/characters/:id/level-events/:eventId/rollback', () => {
    it('restores character fields from beforeSnapshot and deletes events with sequence >= target', async () => {
      const { player, charId } = await createPlayerCharacter();

      // Seed three events: e1 (xp gain → level 2), e2 (growth spend), e3 (word slot).
      await prisma.characterLevelEvent.createMany({
        data: [
          {
            characterId: charId,
            sequence: 1,
            kind: 'XP_LEVEL_UP',
            summary: 'Leveled 1 → 2',
            payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
            beforeSnapshot: { level: 1, xp: 3, growth: 0, wordsNum: 3, words: ['a', 'b', 'c'] },
          },
          {
            characterId: charId,
            sequence: 2,
            kind: 'GROWTH_SPEND',
            summary: 'Spent 2 growth on Health',
            payload: { stat: 'maxHealth', growthSpent: 2 },
            beforeSnapshot: { growth: 7, maxHealth: 13, currentHealth: 13 },
          },
          {
            characterId: charId,
            sequence: 3,
            kind: 'WORD_SLOT_CHANGE',
            summary: 'Added word slot',
            payload: {},
            beforeSnapshot: { wordsNum: 3, words: ['a', 'b', 'c'] },
          },
        ],
      });

      // Forward the character past those events so rollback has something to undo.
      await prisma.character.update({
        where: { id: charId },
        data: { level: 2, xp: 0, growth: 5, maxHealth: 15, currentHealth: 15, wordsNum: 4, words: ['a', 'b', 'c', ''] },
      });

      const events = await prisma.characterLevelEvent.findMany({ where: { characterId: charId }, orderBy: { sequence: 'asc' } });
      const targetEventId = events[1].id; // e2 — rolling back to "before this" should undo e2 and e3.

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events/${targetEventId}/rollback`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.character).toBeTruthy();
      // After undoing e2 + e3, the character should match e2.beforeSnapshot.
      expect(res.body.character.growth).toBe(7);
      expect(res.body.character.maxHealth).toBe(13);
      expect(res.body.character.currentHealth).toBe(13);
      // removedEvents should list e3 then e2 (most recent first).
      expect(res.body.removedEvents.map((e: { sequence: number }) => e.sequence)).toEqual([3, 2]);

      const remaining = await prisma.characterLevelEvent.findMany({ where: { characterId: charId } });
      expect(remaining.map((e) => e.sequence)).toEqual([1]);
    });

    it('returns 404 when event does not exist for this character', async () => {
      const { player, charId } = await createPlayerCharacter();
      const fakeId = '00000000-0000-4000-8000-000000000000';

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events/${fakeId}/rollback`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({});

      expect(res.status).toBe(404);
    });

    it('rejects rollback from a different user with 404', async () => {
      const { charId } = await createPlayerCharacter();
      const intruder = await registerVerifyLogin({
        email: 'intruder3-events@example.com',
        password: 'correct-horse-battery',
        displayName: 'Intruder',
      });

      const event = await prisma.characterLevelEvent.create({
        data: {
          characterId: charId,
          sequence: 1,
          kind: 'XP_LEVEL_UP',
          summary: 'Leveled 1 → 2',
          payload: {},
          beforeSnapshot: { level: 1 },
        },
      });

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events/${event.id}/rollback`)
        .set('Authorization', `Bearer ${intruder.accessToken}`)
        .send({});

      expect(res.status).toBe(404);
    });

    it('rolling back the very first event restores its pre-state and empties the timeline', async () => {
      const { player, charId } = await createPlayerCharacter();

      const event = await prisma.characterLevelEvent.create({
        data: {
          characterId: charId,
          sequence: 1,
          kind: 'XP_LEVEL_UP',
          summary: 'Leveled 1 → 2',
          payload: { fromLevel: 1, toLevel: 2, xpConsumed: 3 },
          beforeSnapshot: { level: 1, xp: 3, growth: 0 },
        },
      });

      await prisma.character.update({
        where: { id: charId },
        data: { level: 2, xp: 0, growth: 8 },
      });

      const res = await request(app)
        .post(`/api/characters/${charId}/level-events/${event.id}/rollback`)
        .set('Authorization', `Bearer ${player.accessToken}`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.character.level).toBe(1);
      expect(res.body.character.xp).toBe(3);
      expect(res.body.character.growth).toBe(0);

      const remaining = await prisma.characterLevelEvent.findMany({ where: { characterId: charId } });
      expect(remaining).toHaveLength(0);
    });
  });
});

async function registerVerifyLogin(creds: { email: string; password: string; displayName: string }) {
  await registerAndVerify(creds);
  return login(creds);
}
