import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { consumeMail } from './setup.js';

const app = createApp();

const PLAYER = {
  email: 'player@example.com',
  password: 'correct-horse-battery',
  displayName: 'Player',
};
const GM = {
  email: 'gm@example.com',
  password: 'correct-horse-battery',
  displayName: 'GM',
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

async function setupGmWithCharacter() {
  await registerAndVerify(PLAYER);
  await registerAndVerify(GM);
  const player = await login(PLAYER);
  const gm = await login(GM);

  // Player creates a character
  const charRes = await request(app)
    .post('/api/characters')
    .set('Authorization', `Bearer ${player.accessToken}`)
    .send({ name: 'Hero', species: 'Human' });
  expect(charRes.status).toBe(201);
  const charId = charRes.body.id as string;

  // Player creates a party with the character
  const partyRes = await request(app)
    .post('/api/parties')
    .set('Authorization', `Bearer ${player.accessToken}`)
    .send({ name: 'Heroes', characterId: charId });
  expect(partyRes.status).toBe(201);
  const inviteCode = partyRes.body.inviteCode as string;
  expect(inviteCode).toBeTruthy();

  // GM joins as observer
  const joinRes = await request(app)
    .post('/api/parties/join-as-gm')
    .set('Authorization', `Bearer ${gm.accessToken}`)
    .send({ inviteCode });
  expect(joinRes.status).toBeLessThan(300);

  return { player, gm, charId };
}

describe('CharacterReviewRequest workflow', () => {
  it('PUT character creates PENDING reviews for new items with stable ids', async () => {
    const { player, charId } = await setupGmWithCharacter();

    const put = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        name: 'Hero',
        species: 'Human',
        learnedSkills: [{ id: 's1', name: 'Stealth', description: 'sneak' }],
        wordPresets: [{ id: 'p1', name: 'Default', selectedWordIndices: [] }],
        specialCombatAbilities: [
          { id: 'a1', name: 'Smash', description: 'big hit', characterId: charId, optionIds: [], baseCost: 1, totalCost: 1, successChance: 12 },
        ],
      });
    expect(put.status).toBe(200);
    expect(Array.isArray(put.body.reviewRequests)).toBe(true);
    expect(put.body.reviewRequests).toHaveLength(3);
    for (const r of put.body.reviewRequests) {
      expect(r.status).toBe('PENDING');
    }
  });

  it('editing an existing item flips its review back to PENDING and clears gmNote', async () => {
    const { player, gm, charId } = await setupGmWithCharacter();

    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        name: 'Hero',
        species: 'Human',
        learnedSkills: [{ id: 's1', name: 'Stealth', description: 'sneak' }],
      })
      .expect(200);

    // GM lists reviews and approves the skill
    const list = await request(app)
      .get(`/api/gm/people/character-review/${charId}`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    const reviewId = list.body[0].id;

    const approve = await request(app)
      .post(`/api/gm/people/character-review/${reviewId}/approve`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    expect(approve.status).toBe(200);
    expect(approve.body.status).toBe('APPROVED');

    // Player edits the description
    const put2 = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        learnedSkills: [{ id: 's1', name: 'Stealth', description: 'extra sneaky' }],
      });
    expect(put2.status).toBe(200);
    expect(put2.body.reviewRequests).toHaveLength(1);
    expect(put2.body.reviewRequests[0].status).toBe('PENDING');
    expect(put2.body.reviewRequests[0].gmNote).toBeNull();
  });

  it('removing an item deletes its review', async () => {
    const { player, charId } = await setupGmWithCharacter();

    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        learnedSkills: [{ id: 's1', name: 'Stealth', description: 'sneak' }],
      })
      .expect(200);

    const after = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({ learnedSkills: [] });
    expect(after.status).toBe(200);
    expect(after.body.reviewRequests).toHaveLength(0);
  });

  it('word preset word changes re-trigger review', async () => {
    const { player, gm, charId } = await setupGmWithCharacter();

    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        words: ['fire', 'wind'],
        wordPresets: [{ id: 'p1', name: 'Default', selectedWordIndices: [0] }],
      })
      .expect(200);

    const list = await request(app)
      .get(`/api/gm/people/character-review/${charId}`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    const reviewId = list.body[0].id;
    await request(app)
      .post(`/api/gm/people/character-review/${reviewId}/approve`)
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .expect(200);

    // Player adds a word to the preset
    const put = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        wordPresets: [{ id: 'p1', name: 'Default', selectedWordIndices: [0, 1] }],
      });
    expect(put.status).toBe(200);
    expect(put.body.reviewRequests[0].status).toBe('PENDING');
  });

  it('GM request-changes records a gmNote and flips status', async () => {
    const { player, gm, charId } = await setupGmWithCharacter();

    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        specialCombatAbilities: [
          { id: 'a1', name: 'Smash', description: 'big hit', characterId: charId, optionIds: [], baseCost: 1, totalCost: 1, successChance: 12 },
        ],
      })
      .expect(200);

    const list = await request(app)
      .get(`/api/gm/people/character-review/${charId}`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    const reviewId = list.body[0].id;

    const rc = await request(app)
      .post(`/api/gm/people/character-review/${reviewId}/request-changes`)
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .send({ gmNote: 'Lower the cost to 2.' });
    expect(rc.status).toBe(200);
    expect(rc.body.status).toBe('CHANGES_REQUESTED');
    expect(rc.body.gmNote).toBe('Lower the cost to 2.');
    expect(rc.body.reviewedById).toBeTruthy();
  });

  it('non-shared GM gets 404 listing reviews', async () => {
    const { charId } = await setupGmWithCharacter();
    // Register an unrelated user
    await registerAndVerify({ email: 'stranger@example.com', password: PLAYER.password, displayName: 'Stranger' });
    const stranger = await login({ email: 'stranger@example.com', password: PLAYER.password });

    const list = await request(app)
      .get(`/api/gm/people/character-review/${charId}`)
      .set('Authorization', `Bearer ${stranger.accessToken}`);
    expect(list.status).toBe(404);
  });

  it('request-changes requires a gmNote', async () => {
    const { player, gm, charId } = await setupGmWithCharacter();
    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({ learnedSkills: [{ id: 's1', name: 'Stealth', description: 'sneak' }] })
      .expect(200);
    const list = await request(app)
      .get(`/api/gm/people/character-review/${charId}`)
      .set('Authorization', `Bearer ${gm.accessToken}`);
    const reviewId = list.body[0].id;
    const rc = await request(app)
      .post(`/api/gm/people/character-review/${reviewId}/request-changes`)
      .set('Authorization', `Bearer ${gm.accessToken}`)
      .send({});
    expect(rc.status).toBe(400);
  });

  it('player can attach a note via reviewNotes without changing item data', async () => {
    const { player, charId } = await setupGmWithCharacter();
    await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        specialCombatAbilities: [
          { id: 'a1', name: 'Smash', description: 'big hit', characterId: charId, optionIds: [], baseCost: 1, totalCost: 1, successChance: 12 },
        ],
      })
      .expect(200);

    const put = await request(app)
      .put(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${player.accessToken}`)
      .send({
        specialCombatAbilities: [
          { id: 'a1', name: 'Smash', description: 'big hit', characterId: charId, optionIds: [], baseCost: 1, totalCost: 1, successChance: 12 },
        ],
        reviewNotes: [{ itemType: 'SPECIAL_COMBAT_ABILITY', itemKey: 'a1', note: 'Please check this' }],
      });
    expect(put.status).toBe(200);
    const review = put.body.reviewRequests.find((r: { itemKey: string }) => r.itemKey === 'a1');
    expect(review.playerNote).toBe('Please check this');
    expect(review.status).toBe('PENDING');
  });
});
