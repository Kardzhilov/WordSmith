import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser, createCustomMonster } from './factories/index.js';

const app = createApp();

describe('Custom monsters — auth', () => {
  it('GET /custom requires auth', async () => {
    expect((await request(app).get('/api/monsters/custom')).status).toBe(401);
  });
  it('POST /custom requires auth', async () => {
    expect((await request(app).post('/api/monsters/custom').send({})).status).toBe(401);
  });
});

describe('GET /api/monsters/custom', () => {
  it('returns only the caller\'s monsters', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    await createCustomMonster({ userId: alice.user.id, name: 'AliceBeast', rank: 'C' });
    await createCustomMonster({ userId: bob.user.id, name: 'BobBeast', rank: 'D' });

    const res = await request(app)
      .get('/api/monsters/custom')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.map((m: { name: string }) => m.name)).toEqual(['AliceBeast']);
  });
});

describe('POST /api/monsters/custom', () => {
  it('creates a monster with the caller as owner', async () => {
    const { accessToken, user } = await createAuthedUser();
    const res = await request(app)
      .post('/api/monsters/custom')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'TestBeast', rank: 'C', data: { hp: 50 } });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('TestBeast');
    expect(res.body.userId).toBe(user.id);
  });

  it('rejects an empty name', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .post('/api/monsters/custom')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: '', rank: 'C', data: {} });
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/monsters/custom/:id', () => {
  it('updates own monster', async () => {
    const { accessToken, user } = await createAuthedUser();
    const monster = await createCustomMonster({
      userId: user.id,
      name: 'Old',
      rank: 'C',
    });
    const res = await request(app)
      .put(`/api/monsters/custom/${monster.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New');
  });

  it('refuses to update another user\'s monster', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const monster = await createCustomMonster({ userId: bob.user.id });
    const res = await request(app)
      .put(`/api/monsters/custom/${monster.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ name: 'Hacked' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects an invalid UUID', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .put('/api/monsters/custom/not-a-uuid')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'X' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/monsters/custom/:id', () => {
  it('deletes own monster', async () => {
    const { accessToken, user } = await createAuthedUser();
    const monster = await createCustomMonster({ userId: user.id });
    const del = await request(app)
      .delete(`/api/monsters/custom/${monster.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(del.status).toBe(204);
    const list = await request(app)
      .get('/api/monsters/custom')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(list.body).toHaveLength(0);
  });

  it('returns 404 when attempting to delete another user\'s monster', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const monster = await createCustomMonster({ userId: bob.user.id });
    const res = await request(app)
      .delete(`/api/monsters/custom/${monster.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.status).toBe(404);
  });
});

describe('POST /api/monsters/custom/import', () => {
  it('imports a list, counting successes and skips', async () => {
    const { accessToken, user } = await createAuthedUser();
    // Pre-existing monster with same (name, rank) → second import row will skip.
    await createCustomMonster({ userId: user.id, name: 'Existing', rank: 'C' });

    const res = await request(app)
      .post('/api/monsters/custom/import')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        version: 1,
        monsters: [
          { name: 'New1', rank: 'E', data: {} },
          { name: 'Existing', rank: 'C', data: {} },
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.imported).toBe(1);
    expect(res.body.skipped).toBe(1);
  });
});

describe('GET /api/monsters/custom/export', () => {
  it('returns the caller\'s monsters with export metadata', async () => {
    const { accessToken, user } = await createAuthedUser();
    await createCustomMonster({ userId: user.id, name: 'X', rank: 'F' });
    const res = await request(app)
      .get('/api/monsters/custom/export')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.version).toBe(1);
    expect(res.body.monsters).toHaveLength(1);
    expect(res.headers['content-disposition']).toMatch(/attachment/);
  });
});
