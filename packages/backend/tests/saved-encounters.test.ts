import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { createAuthedUser, createCharacter, createParty } from './factories/index.js';

const app = createApp();

const staticMonsterTemplate = {
  kind: 'staticMonster',
  rank: 'Common',
  name: 'Training Slime',
  quantity: 2,
} as const;

const difficultySnapshot = {
  version: 1,
  label: 'Moderate',
  totalThreat: 24,
  partySize: 3,
  averagePartyLevel: 2,
} as const;

describe('Saved encounters — auth', () => {
  it('requires auth to list party saved encounters', async () => {
    const party = await createParty();

    const res = await request(app).get(`/api/parties/${party.id}/saved-encounters`);

    expect(res.status).toBe(401);
  });

  it('requires auth to create a saved encounter', async () => {
    const party = await createParty();

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .send({ name: 'Cave Ambush', participantTemplates: [staticMonsterTemplate] });

    expect(res.status).toBe(401);
  });
});

describe('Saved encounters — party scope', () => {
  it('creates and lists saved encounters for the party creator', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id, name: 'Lantern Company' });

    const createRes = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Cave Ambush',
        description: 'Two slimes block the tunnel.',
        participantTemplates: [staticMonsterTemplate],
        difficultySnapshot,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body).toMatchObject({
      name: 'Cave Ambush',
      description: 'Two slimes block the tunnel.',
      partyId: party.id,
      gmUserId: user.id,
      participantTemplates: [staticMonsterTemplate],
      difficultySnapshot,
    });

    const listRes = await request(app)
      .get(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0]).toMatchObject({
      id: createRes.body.id,
      name: 'Cave Ambush',
      partyId: party.id,
      gmUserId: user.id,
    });

    const persisted = await prisma.savedEncounter.findUnique({ where: { id: createRes.body.id } });
    expect(persisted?.partyId).toBe(party.id);
    expect(persisted?.gmUserId).toBe(user.id);
  });

  it('allows a GM observer to save their own encounter templates for the observed party', async () => {
    const owner = await createAuthedUser();
    const observer = await createAuthedUser();
    const party = await createParty({ createdById: owner.user.id });
    await prisma.partyGmObserver.create({ data: { partyId: party.id, userId: observer.user.id } });

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${observer.accessToken}`)
      .send({ name: 'Observer Draft', participantTemplates: [staticMonsterTemplate] });

    expect(res.status).toBe(201);
    expect(res.body.partyId).toBe(party.id);
    expect(res.body.gmUserId).toBe(observer.user.id);
  });

  it('does not list encounters saved by another GM for the same party', async () => {
    const owner = await createAuthedUser();
    const observer = await createAuthedUser();
    const party = await createParty({ createdById: owner.user.id });
    await prisma.partyGmObserver.create({ data: { partyId: party.id, userId: observer.user.id } });

    await prisma.savedEncounter.create({
      data: {
        gmUserId: owner.user.id,
        partyId: party.id,
        name: 'Owner Draft',
        participantTemplates: [staticMonsterTemplate],
      },
    });

    const res = await request(app)
      .get(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${observer.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('rejects callers who are not party creators, admins, or GM observers', async () => {
    const owner = await createAuthedUser();
    const stranger = await createAuthedUser();
    const party = await createParty({ createdById: owner.user.id });

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${stranger.accessToken}`)
      .send({ name: 'Sneaky Draft', participantTemplates: [staticMonsterTemplate] });

    expect(res.status).toBe(403);
  });
});

describe('Saved encounters — validation and mutation', () => {
  it('rejects an empty encounter name', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: '', participantTemplates: [staticMonsterTemplate] });

    expect(res.status).toBe(400);
  });

  it('updates and deletes only the caller-owned saved encounter', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const created = await prisma.savedEncounter.create({
      data: {
        gmUserId: user.id,
        partyId: party.id,
        name: 'Before',
        participantTemplates: [staticMonsterTemplate],
      },
    });

    const updateRes = await request(app)
      .put(`/api/parties/${party.id}/saved-encounters/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'After', participantTemplates: [{ ...staticMonsterTemplate, quantity: 3 }] });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.name).toBe('After');
    expect(updateRes.body.participantTemplates[0].quantity).toBe(3);

    const deleteRes = await request(app)
      .delete(`/api/parties/${party.id}/saved-encounters/${created.id}`)
      .set('Authorization', `Bearer ${accessToken}`);

    expect(deleteRes.status).toBe(204);
    expect(await prisma.savedEncounter.findUnique({ where: { id: created.id } })).toBeNull();
  });

  it('requires party character templates to belong to the same party', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const outsideCharacter = await createCharacter({ userId: user.id });

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Wrong Party Character',
        participantTemplates: [
          { kind: 'partyCharacter', characterId: outsideCharacter.id, nameSnapshot: outsideCharacter.name },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/party/i);
  });
});