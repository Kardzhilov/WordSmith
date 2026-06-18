import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser, createCharacter } from './factories/index.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();

describe('Share — POST /api/share/:charId (enable)', () => {
  it('requires auth', async () => {
    const fakeId = '00000000-0000-4000-8000-000000000000';
    expect(
      (await request(app).post(`/api/share/${fakeId}`).send({ stats: {} })).status,
    ).toBe(401);
  });

  it('creates a SharedStats row and returns its share token', async () => {
    const { accessToken, user } = await createAuthedUser();
    const char = await createCharacter({ userId: user.id });
    const res = await request(app)
      .post(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ stats: { hp: 10 } });
    expect(res.status).toBe(200);
    expect(res.body.shareToken).toMatch(/^wS_/);
    expect(res.body.characterId).toBe(char.id);
  });

  it('preserves the existing token on update', async () => {
    const { accessToken, user } = await createAuthedUser();
    const char = await createCharacter({ userId: user.id });
    const first = await request(app)
      .post(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ stats: { hp: 10 } });
    const second = await request(app)
      .post(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ stats: { hp: 20 } });
    expect(second.body.shareToken).toBe(first.body.shareToken);
  });

  it('refuses sharing another user\'s character', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const bobChar = await createCharacter({ userId: bob.user.id });
    const res = await request(app)
      .post(`/api/share/${bobChar.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ stats: {} });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/share/:token (public read)', () => {
  it('returns the stats payload for a valid token', async () => {
    const { accessToken, user } = await createAuthedUser();
    const char = await createCharacter({ userId: user.id, name: 'Reader' });
    const enable = await request(app)
      .post(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ stats: { hp: 11 } });
    const get = await request(app).get(`/api/share/${enable.body.shareToken}`);
    expect(get.status).toBe(200);
    expect(get.body.characterName).toBe('Reader');
    expect(get.body.stats).toEqual({ hp: 11 });
  });

  it('returns 404 for an unknown token', async () => {
    const res = await request(app).get('/api/share/wS_does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/share/:charId (revoke)', () => {
  it('revokes the share', async () => {
    const { accessToken, user } = await createAuthedUser();
    const char = await createCharacter({ userId: user.id });
    await request(app)
      .post(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ stats: {} });
    const del = await request(app)
      .delete(`/api/share/${char.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(del.status).toBe(204);
    expect(await prisma.sharedStats.findUnique({ where: { characterId: char.id } })).toBeNull();
  });
});

describe('Linked characters — GM read-side', () => {
  it('links to a share token and returns the cached stats', async () => {
    const owner = await createAuthedUser();
    const ownerChar = await createCharacter({ userId: owner.user.id, name: 'Linked' });
    const enable = await request(app)
      .post(`/api/share/${ownerChar.id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ stats: { hp: 33 } });

    const gm = await createAuthedUser();
    const link = await request(app)
      .post('/api/linked-characters')
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .send({ shareToken: enable.body.shareToken });
    expect(link.status).toBe(201);
    expect(link.body.characterName).toBe('Linked');

    const list = await request(app)
      .get('/api/linked-characters')
      .set('Authorization', `Bearer ${gm.accessToken}`);
    expect(list.body).toHaveLength(1);
  });

  it('refresh marks link revoked when the share has been deleted', async () => {
    const owner = await createAuthedUser();
    const ownerChar = await createCharacter({ userId: owner.user.id, name: 'Vanish' });
    const enable = await request(app)
      .post(`/api/share/${ownerChar.id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ stats: { hp: 1 } });

    const gm = await createAuthedUser();
    const link = await request(app)
      .post('/api/linked-characters')
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .send({ shareToken: enable.body.shareToken });

    await request(app)
      .delete(`/api/share/${ownerChar.id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`);

    const refresh = await request(app)
      .post(`/api/linked-characters/${link.body.id}/refresh`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    expect(refresh.status).toBe(410);
    expect(refresh.body.error.code).toBe('SHARE_REVOKED');
  });

  it('delete removes own link, 404 for someone else\'s', async () => {
    const owner = await createAuthedUser();
    const ownerChar = await createCharacter({ userId: owner.user.id });
    const enable = await request(app)
      .post(`/api/share/${ownerChar.id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ stats: {} });
    const gm = await createAuthedUser();
    const otherGm = await createAuthedUser();
    const link = await request(app)
      .post('/api/linked-characters')
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .send({ shareToken: enable.body.shareToken });

    const otherDel = await request(app)
      .delete(`/api/linked-characters/${link.body.id}`)
      .set('Authorization', `Bearer ${otherGm.accessToken}`);
    expect(otherDel.status).toBe(404);

    const del = await request(app)
      .delete(`/api/linked-characters/${link.body.id}`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    expect(del.status).toBe(204);
  });
});
