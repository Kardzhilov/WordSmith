import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createAuthedUser } from './factories/index.js';

const app = createApp();

describe('GET /api/preferences', () => {
  it('rejects unauthenticated callers', async () => {
    const res = await request(app).get('/api/preferences');
    expect(res.status).toBe(401);
  });

  it('returns an empty object when no preferences row exists', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .get('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({});
  });
});

describe('PUT /api/preferences', () => {
  it('inserts then updates the preferences row for the caller', async () => {
    const { accessToken } = await createAuthedUser();
    const insert = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ theme: 'dark', fontSize: 'large', notificationsEnabled: false });
    expect(insert.status).toBe(200);
    expect(insert.body.theme).toBe('dark');
    expect(insert.body.notificationsEnabled).toBe(false);

    const update = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ theme: 'light' });
    expect(update.status).toBe(200);
    expect(update.body.theme).toBe('light');
  });

  it('rejects an invalid theme', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ theme: 'space-grey' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid hex color', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ customPrimary: 'not-a-color' });
    expect(res.status).toBe(400);
  });

  it('accepts a valid hex color', async () => {
    const { accessToken } = await createAuthedUser();
    const res = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ customPrimary: '#ff8800' });
    expect(res.status).toBe(200);
    expect(res.body.customPrimary).toBe('#ff8800');
  });
});
