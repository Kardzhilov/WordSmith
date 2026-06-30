import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { consumeMail } from './setup.js';

const app = createApp();

const REGISTER = {
  email: 'alice@example.com',
  password: 'correct-horse-battery',
  displayName: 'Alice',
};

async function registerAndVerify(overrides: Partial<typeof REGISTER> = {}) {
  const body = { ...REGISTER, ...overrides };
  const reg = await request(app).post('/api/auth/register').send(body);
  expect(reg.status).toBe(202);
  const mail = consumeMail();
  expect(mail).toHaveLength(1);
  const token = mail[0].text.split(':')[1];
  const verify = await request(app).post('/api/auth/verify-email').send({ token });
  expect(verify.status).toBe(200);
  return body;
}

async function login(creds = { email: REGISTER.email, password: REGISTER.password }) {
  const res = await request(app).post('/api/auth/login').send(creds);
  expect(res.status).toBe(200);
  return {
    accessToken: res.body.accessToken as string,
    cookie: res.headers['set-cookie'] as unknown as string[] | string,
    user: res.body.user,
  };
}

describe('auth flow', () => {
  it('rejects login before verification', async () => {
    const reg = await request(app).post('/api/auth/register').send(REGISTER);
    expect(reg.status).toBe(202);
    consumeMail();
    const login = await request(app).post('/api/auth/login').send({
      email: REGISTER.email,
      password: REGISTER.password,
    });
    expect(login.status).toBe(401);
  });

  it('register → verify → login → /me works', async () => {
    await registerAndVerify();
    const { accessToken, user } = await login();
    expect(user.emailVerified).toBe(true);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(REGISTER.email);
  });

  it('rejects duplicate registration', async () => {
    await registerAndVerify();
    const dup = await request(app).post('/api/auth/register').send(REGISTER);
    expect(dup.status).toBe(409);
  });

  it('rejects bad password', async () => {
    await registerAndVerify();
    const bad = await request(app).post('/api/auth/login').send({
      email: REGISTER.email,
      password: 'wrong-password',
    });
    expect(bad.status).toBe(401);
  });

  it('refresh rotates and old token is rejected', async () => {
    await registerAndVerify();
    const session = await login();
    const cookie = Array.isArray(session.cookie) ? session.cookie[0] : session.cookie;

    const r1 = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(r1.status).toBe(200);

    // Old cookie now revoked
    const r2 = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(r2.status).toBe(401);
  });

  it('password reset flow works', async () => {
    await registerAndVerify();
    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: REGISTER.email });
    expect(forgot.status).toBe(202);
    const mail = consumeMail();
    expect(mail).toHaveLength(1);
    const token = mail[0].text.split(':')[1];

    const reset = await request(app).post('/api/auth/reset-password').send({
      token,
      password: 'new-password-12345',
    });
    expect(reset.status).toBe(200);

    const ok = await request(app).post('/api/auth/login').send({
      email: REGISTER.email,
      password: 'new-password-12345',
    });
    expect(ok.status).toBe(200);
  });
});

describe('characters API', () => {
  it('owner can CRUD; cross-user gets 404', async () => {
    await registerAndVerify();
    const a = await login();
    await registerAndVerify({ email: 'bob@example.com', displayName: 'Bob' });
    const b = await login({ email: 'bob@example.com', password: REGISTER.password });

    const create = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'Hero', species: 'Human' });
    expect(create.status).toBe(201);
    const charId = create.body.id;

    const aGet = await request(app)
      .get(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${a.accessToken}`);
    expect(aGet.status).toBe(200);

    const bGet = await request(app)
      .get(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${b.accessToken}`);
    expect(bGet.status).toBe(404);

    const bDel = await request(app)
      .delete(`/api/characters/${charId}`)
      .set('Authorization', `Bearer ${b.accessToken}`);
    expect(bDel.status).toBe(404);
  });

  const retiredSpeciesName = ['Iv', 'oran'].join('');
  const retiredDisplaySpeciesName = ['Iv', 'orian'].join('');

  it.each([retiredSpeciesName, retiredDisplaySpeciesName, 'Space Goblin'])(
    'rejects unsupported species "%s" when creating a character',
    async (species) => {
      await registerAndVerify();
      const a = await login();

      const create = await request(app)
        .post('/api/characters')
        .set('Authorization', `Bearer ${a.accessToken}`)
        .send({ name: 'Unsupported Species', species });

      expect(create.status).toBe(400);
      expect(create.body.error.code).toBe('VALIDATION_ERROR');
    },
  );

  it('rejects unsupported species when updating a character', async () => {
    await registerAndVerify();
    const a = await login();

    const create = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'Hero', species: 'Human' });
    expect(create.status).toBe(201);

    const update = await request(app)
      .put(`/api/characters/${create.body.id}`)
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ species: 'Space Goblin' });

    expect(update.status).toBe(400);
    expect(update.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('DELETE /api/auth/me', () => {
  it('requires authentication', async () => {
    const res = await request(app).delete('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('deletes the user and their owned data, then login fails', async () => {
    await registerAndVerify();
    const a = await login();

    // Create owned data: a character and a party
    const char = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'Hero', species: 'Human' });
    expect(char.status).toBe(201);

    const party = await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'Adventurers', characterId: char.body.id });
    expect(party.status).toBe(201);

    const del = await request(app)
      .delete('/api/auth/me')
      .set('Authorization', `Bearer ${a.accessToken}`);
    expect(del.status).toBe(200);

    // Subsequent login with same credentials must fail
    const reLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: REGISTER.email, password: REGISTER.password });
    expect(reLogin.status).toBe(401);

    // The same email can be re-registered (uniqueness freed)
    const reReg = await request(app).post('/api/auth/register').send(REGISTER);
    expect(reReg.status).toBe(202);
  });

  it('cascades through parties created by the user', async () => {
    await registerAndVerify();
    const a = await login();
    await registerAndVerify({ email: 'bob@example.com', displayName: 'Bob' });
    const b = await login({ email: 'bob@example.com', password: REGISTER.password });

    // Bob creates a character and a party
    const bChar = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${b.accessToken}`)
      .send({ name: 'Bobby', species: 'Human' });
    const bParty = await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${b.accessToken}`)
      .send({ name: 'Bs', characterId: bChar.body.id });

    // Alice creates a character + her own party
    const aChar = await request(app)
      .post('/api/characters')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'Alyx', species: 'Elf' });
    await request(app)
      .post('/api/parties')
      .set('Authorization', `Bearer ${a.accessToken}`)
      .send({ name: 'As', characterId: aChar.body.id });

    // Delete Alice
    const del = await request(app)
      .delete('/api/auth/me')
      .set('Authorization', `Bearer ${a.accessToken}`);
    expect(del.status).toBe(200);

    // Bob's party still exists
    const list = await request(app)
      .get('/api/parties')
      .set('Authorization', `Bearer ${b.accessToken}`);
    expect(list.status).toBe(200);
    const ids = (list.body as Array<{ id: string }>).map((p) => p.id);
    expect(ids).toContain(bParty.body.id);
  });
});
