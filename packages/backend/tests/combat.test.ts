import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser } from './factories/index.js';

const app = createApp();

describe('Combat session — auth', () => {
  it('GET requires auth', async () => {
    expect((await request(app).get('/api/combat')).status).toBe(401);
  });
  it('POST requires auth', async () => {
    expect((await request(app).post('/api/combat').send({})).status).toBe(401);
  });
  it('DELETE requires auth', async () => {
    expect((await request(app).delete('/api/combat')).status).toBe(401);
  });
});

describe('GET /api/combat', () => {
  it('returns null when no session exists', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .get('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toBeNull();
  });
});

describe('POST /api/combat', () => {
  it('creates a session with defaults', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.round).toBe(1);
    expect(res.body.isActive).toBe(true);
    expect(res.body.participants).toEqual([]);
  });

  it('upserts on subsequent POSTs', async () => {
    const { accessToken } = await createAuthedUser();
    const a = await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ round: 1, participants: [{ id: 'p1' }] });
    expect(a.status).toBe(200);
    const b = await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ round: 5, participants: [{ id: 'p1' }, { id: 'p2' }] });
    expect(b.status).toBe(200);
    expect(b.body.round).toBe(5);
    expect(b.body.participants).toHaveLength(2);

    const get = await request(app)
      .get('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(get.body.round).toBe(5);
  });

  it('rejects round < 1', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ round: 0 });
    expect(res.status).toBe(400);
  });

  it('persists freeform team and teamLabel on participants across save/load (C3)', async () => {
    const { accessToken } = await createAuthedUser();
    const participant = { id: 'c1', name: 'Ari', type: 'character', team: 'players', teamLabel: 'Heroes' };
    const post = await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ round: 1, participants: [participant] });
    expect(post.status).toBe(200);

    const get = await request(app)
      .get('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(get.status).toBe(200);
    expect(get.body.participants[0]).toMatchObject({ id: 'c1', team: 'players', teamLabel: 'Heroes' });
  });
});

describe('DELETE /api/combat', () => {
  it('clears the session for the caller (idempotent)', async () => {
    const { accessToken } = await createAuthedUser();
    await request(app)
      .post('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ round: 3 });
    const del = await request(app)
      .delete('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(del.status).toBe(204);
    const get = await request(app)
      .get('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(get.body).toBeNull();

    // Second delete is also a 204 (deleteMany returns count 0 but never throws).
    const del2 = await request(app)
      .delete('/api/combat')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(del2.status).toBe(204);
  });
});
