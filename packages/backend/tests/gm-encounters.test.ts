import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { createAuthedUser, createCharacter, createParty } from './factories/index.js';

const app = createApp();

const teams = [
  { id: 'team-a', label: 'Team A' },
  { id: 'enemies', label: 'Enemies', isHostileToAll: true },
] as const;

const monsterTemplate = { kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 2, team: 'enemies' } as const;

async function addMember(partyId: string, characterId: string): Promise<void> {
  await prisma.partyMember.create({ data: { partyId, characterId } });
}

describe('GM encounters — auth', () => {
  it('requires auth to list', async () => {
    const res = await request(app).get('/api/gm/encounters');
    expect(res.status).toBe(401);
  });

  it('requires auth to create', async () => {
    const res = await request(app).post('/api/gm/encounters').send({ name: 'x', teams, participantTemplates: [monsterTemplate] });
    expect(res.status).toBe(401);
  });
});

describe('GM encounters — create across multiple parties', () => {
  it('creates a GM-owned encounter spanning two managed parties', async () => {
    const { accessToken, user } = await createAuthedUser();
    const partyA = await createParty({ createdById: user.id });
    const partyB = await createParty({ createdById: user.id });
    const charA = await createCharacter({ name: 'Ari' });
    const charB = await createCharacter({ name: 'Bo' });
    await addMember(partyA.id, charA.id);
    await addMember(partyB.id, charB.id);

    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Crossroads Ambush',
        teams,
        participantTemplates: [
          monsterTemplate,
          { kind: 'partyCharacter', characterId: charA.id, nameSnapshot: 'Ari', partyId: partyA.id, team: 'team-a' },
          { kind: 'partyCharacter', characterId: charB.id, nameSnapshot: 'Bo', partyId: partyB.id, team: 'team-a' },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Crossroads Ambush', gmUserId: user.id, partyId: null, teams });
    expect(res.body.participantTemplates).toHaveLength(3);

    const persisted = await prisma.savedEncounter.findUnique({ where: { id: res.body.id } });
    expect(persisted?.partyId).toBeNull();
  });

  it('rejects (403) when a referenced party is not managed by the GM', async () => {
    const { accessToken } = await createAuthedUser();
    const otherOwner = await createAuthedUser();
    const foreignParty = await createParty({ createdById: otherOwner.user.id });
    const foreignChar = await createCharacter();
    await addMember(foreignParty.id, foreignChar.id);

    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Sneaky',
        teams,
        participantTemplates: [{ kind: 'partyCharacter', characterId: foreignChar.id, nameSnapshot: 'X', partyId: foreignParty.id, team: 'team-a' }],
      });

    expect(res.status).toBe(403);
  });

  it('rejects (400) a party character that is not a member of its party', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const strayChar = await createCharacter();

    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Bad member',
        teams,
        participantTemplates: [{ kind: 'partyCharacter', characterId: strayChar.id, nameSnapshot: 'Stray', partyId: party.id, team: 'team-a' }],
      });

    expect(res.status).toBe(400);
  });

  it('rejects (400) a template referencing an undeclared team', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Bad team', teams, participantTemplates: [{ ...monsterTemplate, team: 'ghosts' }] });

    expect(res.status).toBe(400);
  });

  it('rejects (400) a reserved "draw" team id', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: 'Reserved',
        teams: [{ id: 'draw', label: 'Draw' }, ...teams],
        participantTemplates: [monsterTemplate],
      });

    expect(res.status).toBe(400);
  });

  it('allows an all-monster encounter with no referenced party (ownership only)', async () => {
    const { accessToken, user } = await createAuthedUser();
    const res = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Monsters only', teams, participantTemplates: [monsterTemplate] });

    expect(res.status).toBe(201);
    expect(res.body.gmUserId).toBe(user.id);
  });
});

describe('GM encounters — ownership scoping', () => {
  it('lists only the calling GM encounters and 404s another GM', async () => {
    const owner = await createAuthedUser();
    const other = await createAuthedUser();
    const created = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'Mine', teams, participantTemplates: [monsterTemplate] });

    const ownerList = await request(app).get('/api/gm/encounters').set('Authorization', `Bearer ${owner.accessToken}`);
    expect(ownerList.body.map((e: { id: string }) => e.id)).toContain(created.body.id);

    const otherList = await request(app).get('/api/gm/encounters').set('Authorization', `Bearer ${other.accessToken}`);
    expect(otherList.body.map((e: { id: string }) => e.id)).not.toContain(created.body.id);

    const otherGet = await request(app).get(`/api/gm/encounters/${created.body.id}`).set('Authorization', `Bearer ${other.accessToken}`);
    expect(otherGet.status).toBe(404);

    const otherDelete = await request(app).delete(`/api/gm/encounters/${created.body.id}`).set('Authorization', `Bearer ${other.accessToken}`);
    expect(otherDelete.status).toBe(404);
  });

  it('updates name and templates for the owning GM and deletes it', async () => {
    const owner = await createAuthedUser();
    const created = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'Before', teams, participantTemplates: [monsterTemplate] });

    const updated = await request(app)
      .put(`/api/gm/encounters/${created.body.id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ name: 'After', teams, participantTemplates: [{ ...monsterTemplate, quantity: 5 }] });

    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('After');
    expect(updated.body.participantTemplates[0].quantity).toBe(5);

    const deleted = await request(app).delete(`/api/gm/encounters/${created.body.id}`).set('Authorization', `Bearer ${owner.accessToken}`);
    expect(deleted.status).toBe(204);

    const gone = await request(app).get(`/api/gm/encounters/${created.body.id}`).set('Authorization', `Bearer ${owner.accessToken}`);
    expect(gone.status).toBe(404);
  });
});

describe('GM encounters — legacy adapter + deprecated alias', () => {
  it('adapts a legacy (teams=[]) row into players + enemies with current members on read', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });
    const member = await createCharacter({ name: 'Vera' });
    await addMember(party.id, member.id);

    const legacy = await prisma.savedEncounter.create({
      data: {
        gmUserId: user.id,
        partyId: party.id,
        name: 'Legacy Drill',
        participantTemplates: [{ kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 1 }],
      },
    });

    const res = await request(app).get(`/api/gm/encounters/${legacy.id}`).set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.teams).toEqual([
      { id: 'players', label: 'Players' },
      { id: 'enemies', label: 'Enemies', isHostileToAll: true },
    ]);
    expect(res.body.participantTemplates).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'staticMonster', name: 'Slime', team: 'enemies' }),
      expect.objectContaining({ kind: 'partyCharacter', characterId: member.id, nameSnapshot: 'Vera', partyId: party.id, team: 'players' }),
    ]));
  });

  it('keeps the deprecated party-scoped alias working with a Deprecation header', async () => {
    const { accessToken, user } = await createAuthedUser();
    const party = await createParty({ createdById: user.id });

    const res = await request(app)
      .post(`/api/parties/${party.id}/saved-encounters`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Via alias', participantTemplates: [{ kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 1 }] });

    expect(res.status).toBe(201);
    expect(res.headers.deprecation).toBe('true');
  });

  it('does not materialize members for a legacy row whose party the caller no longer manages', async () => {
    const owner = await createAuthedUser();
    const observer = await createAuthedUser();
    const party = await createParty({ createdById: owner.user.id });
    const member = await createCharacter({ name: 'Vera' });
    await addMember(party.id, member.id);
    const obs = await prisma.partyGmObserver.create({ data: { partyId: party.id, userId: observer.user.id } });

    // Observer owns a legacy (teams=[]) encounter for the party while still managing it.
    const legacy = await prisma.savedEncounter.create({
      data: {
        gmUserId: observer.user.id,
        partyId: party.id,
        name: 'Observer Legacy',
        participantTemplates: [{ kind: 'staticMonster', rank: 'Common', name: 'Slime', quantity: 1 }],
      },
    });

    // Observer loses management of the party.
    await prisma.partyGmObserver.delete({ where: { id: obs.id } });

    const res = await request(app).get(`/api/gm/encounters/${legacy.id}`).set('Authorization', `Bearer ${observer.accessToken}`);

    expect(res.status).toBe(200);
    // Teams are still synthesized, but the party roster must NOT be exposed anymore.
    expect(res.body.participantTemplates.some((t: { kind: string }) => t.kind === 'partyCharacter')).toBe(false);
  });

  it('rejects (400) an update that narrows teams below an existing stored template team', async () => {
    const { accessToken } = await createAuthedUser();
    const created = await request(app)
      .post('/api/gm/encounters')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Coverage', teams, participantTemplates: [monsterTemplate] });

    const res = await request(app)
      .put(`/api/gm/encounters/${created.body.id}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ teams: [{ id: 'only-this', label: 'Only' }] });

    expect(res.status).toBe(400);
  });
});
