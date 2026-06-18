import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('lib/password', () => {
  it('hashes and verifies a password round-trip', async () => {
    const hash = await hashPassword('correct-horse-battery');
    expect(hash).not.toBe('correct-horse-battery');
    expect(hash).toMatch(/^\$2[aby]\$/);
    await expect(verifyPassword('correct-horse-battery', hash)).resolves.toBe(true);
  });

  it('rejects an incorrect password', async () => {
    const hash = await hashPassword('correct-horse-battery');
    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false);
  });

  it('produces distinct hashes for the same plaintext (random salt)', async () => {
    const [a, b] = await Promise.all([hashPassword('same'), hashPassword('same')]);
    expect(a).not.toBe(b);
  });
});
