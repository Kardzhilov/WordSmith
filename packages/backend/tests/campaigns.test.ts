import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser, createParty, createCharacter } from './factories/index.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();

async function joinPartyAs(userId: string, partyId: string) {
  const c = await createCharacter({ userId });
  await prisma.partyMember.create({
    data: { partyId, characterId: c.id, role: 'standard' },
  });
}

describe('Campaigns — auth', () => {
  it('GET requires auth', async () => {
    expect((await request(app).get('/api/campaigns?partyId=' + 'a'.repeat(36))).status).toBe(401);
  });
  it('POST requires auth', async () => {
    expect((await request(app).post('/api/campaigns').send({})).status).toBe(401);
  });
});

describe('GET /api/campaigns', () => {
  it('rejects when partyId is not a valid UUID', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .get('/api/campaigns?partyId=not-a-uuid')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(400);
  });

  it('refuses when the caller is not a member of the party', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const party = await createParty({ createdById: bob.user.id });
    const res = await request(app)
      .get(`/api/campaigns?partyId=${party.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(res.status).toBe(403);
  });

  it('returns campaigns for a party the caller created', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    await prisma.campaign.create({
      data: { partyId: party.id, title: 'Chapter 1' },
    });
    const res = await request(app)
      .get(`/api/campaigns?partyId=${party.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.map((c: { title: string }) => c.title)).toEqual(['Chapter 1']);
  });

  it('allows a non-creator member to read campaigns', async () => {
    const owner = await createAuthedUser();
    const member = await createAuthedUser();
    const party = await createParty({ createdById: owner.user.id });
    await joinPartyAs(member.user.id, party.id);
    await prisma.campaign.create({ data: { partyId: party.id, title: 'Shared' } });
    const res = await request(app)
      .get(`/api/campaigns?partyId=${party.id}`)
      .set('Authorization', `Bearer ${member.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe('POST /api/campaigns', () => {
  it('creates a campaign for a party the caller owns', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ partyId: party.id, title: 'Saga' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Saga');
  });

  it('rejects creation when the caller is not a member', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const party = await createParty({ createdById: bob.user.id });
    const res = await request(app)
      .post('/api/campaigns')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ partyId: party.id, title: 'Hijack' });
    expect(res.status).toBe(403);
  });
});

describe('PUT /api/campaigns/:id', () => {
  it('updates own campaign', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const c = await prisma.campaign.create({ data: { partyId: party.id, title: 'Old' } });
    const res = await request(app)
      .put(`/api/campaigns/${c.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New');
  });

  it('404 for a nonexistent campaign', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .put('/api/campaigns/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'X' });
    expect(res.status).toBe(404);
  });

  it('403 when caller is not a party member', async () => {
    const alice = await createAuthedUser();
    const bob = await createAuthedUser();
    const party = await createParty({ createdById: bob.user.id });
    const c = await prisma.campaign.create({ data: { partyId: party.id, title: 'X' } });
    const res = await request(app)
      .put(`/api/campaigns/${c.id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ title: 'Hacked' });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/campaigns/:id', () => {
  it('deletes own campaign', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const c = await prisma.campaign.create({ data: { partyId: party.id, title: 'X' } });
    const del = await request(app)
      .delete(`/api/campaigns/${c.id}`)
      .set('Authorization', `Bearer ${accessToken}`);
    expect(del.status).toBe(204);
    expect(await prisma.campaign.findUnique({ where: { id: c.id } })).toBeNull();
  });

  it('404 for nonexistent', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .delete('/api/campaigns/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(404);
  });
});
