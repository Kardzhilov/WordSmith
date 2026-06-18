import { describe, it, expect } from 'vitest';
import {
  createUser,
  createAuthedUser,
  createParty,
  createCharacter,
  createCustomMonster,
} from './factories/index.js';
import { prisma } from '../src/lib/prisma.js';
import { REFRESH_COOKIE_NAME } from '../src/services/authService.js';

describe('tests/factories', () => {
  describe('createUser', () => {
    it('persists a user with default fields and returns plain password', async () => {
      const { user, plainPassword } = await createUser();
      expect(user.id).toMatch(/[0-9a-f-]{36}/);
      expect(user.email).toContain('@');
      expect(user.passwordHash).toBeTruthy();
      expect(user.passwordHash).not.toBe(plainPassword);
      expect(user.emailVerifiedAt).toBeInstanceOf(Date);
      const round = await prisma.user.findUnique({ where: { id: user.id } });
      expect(round?.email).toBe(user.email);
    });

    it('respects email/displayName/emailVerified overrides', async () => {
      const { user } = await createUser({
        email: 'override@test.local',
        displayName: 'Override',
        emailVerified: false,
      });
      expect(user.email).toBe('override@test.local');
      expect(user.displayName).toBe('Override');
      expect(user.emailVerifiedAt).toBeNull();
    });
  });

  describe('createAuthedUser', () => {
    it('returns access token and refresh cookie that can be replayed', async () => {
      const { user, accessToken, refreshCookie } = await createAuthedUser();
      expect(user.id).toBeTruthy();
      expect(accessToken).toMatch(/\.[A-Za-z0-9_\-=]+$/);
      expect(refreshCookie).toContain(`${REFRESH_COOKIE_NAME}=`);
    });
  });

  describe('createParty', () => {
    it('persists a party owned by the given user', async () => {
      const { user } = await createUser();
      const party = await createParty({ createdById: user.id });
      expect(party.createdById).toBe(user.id);
      expect(party.inviteCode).toMatch(/.+/);
    });

    it('creates an owner user when createdById is omitted', async () => {
      const party = await createParty();
      const owner = await prisma.user.findUnique({ where: { id: party.createdById } });
      expect(owner).not.toBeNull();
    });
  });

  describe('createCharacter', () => {
    it('persists a character belonging to the given user', async () => {
      const { user } = await createUser();
      const char = await createCharacter({ userId: user.id, name: 'Khazgar', species: 'Dwarf' });
      expect(char.userId).toBe(user.id);
      expect(char.name).toBe('Khazgar');
      expect(char.species).toBe('Dwarf');
    });
  });

  describe('createCustomMonster', () => {
    it('persists a custom monster for the user', async () => {
      const { user } = await createUser();
      const monster = await createCustomMonster({ userId: user.id, name: 'TestBeast', rank: 'Common' });
      expect(monster.userId).toBe(user.id);
      expect(monster.name).toBe('TestBeast');
      expect(monster.rank).toBe('Common');
    });
  });
});
