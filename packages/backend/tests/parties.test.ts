import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser, createCharacter } from './factories/index.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();

describe('Parties — auth', () => {
  it('GET / requires auth', async () => {
    expect((await request(app).get('/api/parties')).status).toBe(401);
  });
  it('POST / requires auth', async () => {
    expect((await request(app).post('/api/parties').send({})).status).toBe(401);
  });
});

describe('POST /api/parties', () => {
  it('creates a party with a generated invite code; caller is recorded as creator', async () => {
    const { accessToken, user } = await createAuthedUser();
    const res = await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Alpha' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Alpha');
    expect(res.body.rank).toBe('F');
    expect(res.body.inviteCode).toBeTruthy();
    expect(res.body.createdById).toBe(user.id);
  });

  it('attaches an admin member when characterId is supplied', async () => {
    const { accessToken, user } = await createAuthedUser();
    const char = await createCharacter({ userId: user.id });
    const res = await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Beta', characterId: char.id });
    expect(res.status).toBe(201);
    expect(res.body.members).toHaveLength(1);
    expect(res.body.members[0].role).toBe('admin');
    expect(res.body.members[0].character.id).toBe(char.id);
  });

  it('ignores characterId that does not belong to the caller', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const bobChar = await createCharacter({ userId: bob.user.id });
    const res = await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ name: 'Gamma', characterId: bobChar.id });
    expect(res.status).toBe(201);
    expect(res.body.members).toHaveLength(0);
  });

  it('rejects an empty name', async () => {
    const { accessToken } = await createAuthedUser();
    expect(
      (await request(app)
        .post('/api/parties')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: '' })).status,
    ).toBe(400);
  });
});

describe('GET /api/parties', () => {
  it('returns parties created by the caller', async () => {
    const { accessToken, user } = await createAuthedUser();
    await prisma.party.create({
      data: { name: 'Solo', rank: 'F', inviteCode: 'invite-solo', createdById: user.id },
    });
    const res = await request(app)
      .get('/api/parties')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.map((p: { name: string }) => p.name)).toEqual(['Solo']);
  });

  it('does NOT return parties the caller has no relation to', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    await prisma.party.create({
      data: { name: 'BobsParty', rank: 'F', inviteCode: 'invite-bob', createdById: bob.user.id },
    });
    const res = await request(app)
      .get('/api/parties')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.body).toHaveLength(0);
  });
});

describe('GET /api/parties/:id', () => {
  it('returns the full party for a member', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'Read', rank: 'F', inviteCode: 'invite-read', createdById: user.id },
    });
    const res = await request(app)
      .get(`/api/parties/${party.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(party.id);
  });

  it('returns 404 for a non-member caller', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'BobsParty', rank: 'F', inviteCode: 'invite-bob2', createdById: bob.user.id },
    });
    const res = await request(app)
      .get(`/api/parties/${party.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.status).toBe(404);
  });

  it('rejects an invalid UUID', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .get('/api/parties/not-a-uuid')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/parties/:id/credits', () => {
  it('updates credits for a member', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'Cred', rank: 'F', inviteCode: 'inv-cred', createdById: user.id },
    });
    const res = await request(app)
      .patch(`/api/parties/${party.id}/credits`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ credits: 42 });
    expect(res.status).toBe(200);
    expect(res.body.credits).toBe(42);
  });

  it('rejects negative credits', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'Cred2', rank: 'F', inviteCode: 'inv-cred2', createdById: user.id },
    });
    const res = await request(app)
      .patch(`/api/parties/${party.id}/credits`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ credits: -1 });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/parties/:id', () => {
  it('deletes own party', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'Doomed', rank: 'F', inviteCode: 'inv-doom', createdById: user.id },
    });
    const res = await request(app)
      .delete(`/api/parties/${party.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(204);
    expect(await prisma.party.findUnique({ where: { id: party.id } })).toBeNull();
  });

  it('refuses to delete another user\'s party', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const party = await prisma.party.create({
      data: { name: 'BobsParty', rank: 'F', inviteCode: 'inv-bob3', createdById: bob.user.id },
    });
    const res = await request(app)
      .delete(`/api/parties/${party.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.status).toBe(403);
  });
});
