import { describe, expect, it } from 'vitest';
import { mapCharacterAbilities, mapMonsterActions } from './abilitySupport';
import type { GmCharacterProfile } from '@wordsmith/shared';
import type { Monster } from '../../types/Monster';

describe('abilitySupport', () => {
  it('maps structured character damage abilities and reports unsupported abilities', () => {
    const profile: GmCharacterProfile = {
      id: 'char-1',
      name: 'Ari',
      specialCombatAbilities: [
        { id: 'burn', name: 'Burning Word', primaryCategory: 'damage', damageBase: '2d6', damageType: 'Fire', totalCost: 3 },
        { id: 'dash', name: 'Blink Step', primaryCategory: 'movement', totalCost: 2 },
        { id: 'fear', name: 'Rattle Nerves', primaryCategory: 'effect', totalCost: 2, conditions: ['Frightened'] },
      ],
    };

    const result = mapCharacterAbilities(profile);

    expect(result.actions).toEqual([
      expect.objectContaining({ kind: 'characterAbility', id: 'burn', name: 'Burning Word', damageFormula: '2d6', damageType: 'Fire', staminaCost: 3 }),
    ]);
    expect(result.capabilityGaps).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'unsupportedCharacterAbility', participantId: 'char-1', message: expect.stringContaining('Blink Step') }),
      expect.objectContaining({ code: 'unsupportedCharacterAbility', participantId: 'char-1', message: expect.stringContaining('Rattle Nerves') }),
    ]));
  });

  it('adds a fallback character attack and gap when no supported damage ability exists', () => {
    const result = mapCharacterAbilities({ id: 'char-2', name: 'Bo', specialCombatAbilities: [] });

    expect(result.actions).toEqual([
      expect.objectContaining({ kind: 'basicFallback', name: 'Basic fallback attack', damageFormula: '1d4', staminaCost: 2 }),
    ]);
    expect(result.capabilityGaps).toEqual([
      expect.objectContaining({ code: 'characterFallbackAttackUsed', participantId: 'char-2' }),
    ]);
  });

  it('uses equipped weapon damage for fallback attacks when available', () => {
    const result = mapCharacterAbilities({
      id: 'char-3',
      name: 'Cy',
      specialCombatAbilities: [],
      inventory: [
        { name: 'Training Sword', worn: true, isWeapon: true, weaponStats: { hit: 2, damage: '1d8', description: 'steady' } },
      ],
    });

    expect(result.actions).toEqual([
      expect.objectContaining({ kind: 'basicFallback', name: 'Training Sword', damageFormula: '1d8', staminaCost: 2 }),
    ]);
    expect(result.capabilityGaps).toEqual([
      expect.objectContaining({ code: 'characterFallbackAttackUsed', message: expect.stringContaining('Training Sword') }),
    ]);
  });

  it('maps monster attacks and reports free-text special abilities as gaps', () => {
    const monster: Monster = {
      name: 'Goblin',
      description: 'A small hostile creature.',
      health: 15,
      defense: 4,
      actions: 3,
      speed: 6,
      movement_types: ['Land'],
      attacks: [
        { name: 'Rusty Dagger', toHit: '+3', damage: '1d4+2', damageType: 'Normal', range: 'Melee', target: 'Single', exertion: 1 },
        { name: 'Pocket Sand', toHit: '+2', effect: 'Blind', range: 'Melee', target: 'Single', exertion: 1 },
      ],
      specialAbilities: ['Pack Tactics: advantage near allies'],
      restCheck: 10,
      immunities: [],
      weaknesses: [],
      resistances: [],
      relations: [],
      size: 'Small',
      type: ['Humanoid'],
      rank: 'E',
      attitude: 'Hostile',
    };

    const result = mapMonsterActions(monster, 'enemy-goblin-1');

    expect(result.actions).toEqual([
      expect.objectContaining({ kind: 'monsterAttack', name: 'Rusty Dagger', damageFormula: '1d4+2', damageType: 'Normal', exertion: 1 }),
    ]);
    expect(result.capabilityGaps).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'unsupportedMonsterAttack', participantId: 'enemy-goblin-1', message: expect.stringContaining('Pocket Sand') }),
      expect.objectContaining({ code: 'unsupportedMonsterSpecialAbility', participantId: 'enemy-goblin-1', message: expect.stringContaining('Pack Tactics') }),
    ]));
  });
});