import { describe, expect, it } from 'vitest';
import { monsterService } from './monsterService';

describe('monsterService', () => {
  it('loads ranked static monsters from the bestiary data folders', async () => {
    const monsters = await monsterService.loadMonsters();

    expect(monsters.length).toBeGreaterThan(0);
    expect(monsters.map((monster) => monster.name)).toContain('Chicken');
    expect(monsters.map((monster) => monster.name)).toContain('Goblin');
    expect(monsters.find((monster) => monster.name === 'Goblin')?._rank).toBe('E');
  });
});