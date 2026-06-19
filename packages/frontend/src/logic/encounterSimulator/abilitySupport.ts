import type { GmCharacterProfile } from '@wordsmith/shared';
import type { Attack, DamageType, Monster } from '../../types/Monster';
import type { SimulationAction, SimulatorCapabilityGap } from './types';

interface AbilityLike {
  id?: unknown;
  name?: unknown;
  primaryCategory?: unknown;
  damageBase?: unknown;
  damageType?: unknown;
  totalCost?: unknown;
  toHitModifier?: unknown;
}

interface EquippedWeaponLike {
  name: string;
  weaponStats: { damage: string };
}

const isDamageType = (value: unknown): value is DamageType => (
  typeof value === 'string' && ['Normal', 'Magic', 'Fire', 'Ice', 'Lightning', 'Poison', 'Holy', 'Dark', 'Earth', 'Mental'].includes(value)
);

const toDamageType = (value: unknown): DamageType => (isDamageType(value) ? value : 'Normal');

const toNumber = (value: unknown, fallback: number): number => (
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
);

const toString = (value: unknown): string | undefined => (
  typeof value === 'string' && value.trim().length > 0 ? value : undefined
);

const abilityArray = (value: unknown): AbilityLike[] => (
  Array.isArray(value) ? value.filter((item): item is AbilityLike => Boolean(item) && typeof item === 'object') : []
);

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object';

const equippedWeapon = (value: unknown): EquippedWeaponLike | undefined => {
  if (!Array.isArray(value)) return undefined;
  for (const item of value) {
    if (!isRecord(item) || item.worn !== true || item.isWeapon !== true || !isRecord(item.weaponStats)) continue;
    const name = toString(item.name);
    const damage = toString(item.weaponStats.damage);
    if (name && damage) return { name, weaponStats: { damage } };
  }
  return undefined;
};

export function mapCharacterAbilities(profile: Pick<GmCharacterProfile, 'id' | 'name' | 'specialCombatAbilities' | 'inventory'>): {
  actions: SimulationAction[];
  capabilityGaps: SimulatorCapabilityGap[];
} {
  const actions: SimulationAction[] = [];
  const capabilityGaps: SimulatorCapabilityGap[] = [];

  for (const ability of abilityArray(profile.specialCombatAbilities)) {
    const name = toString(ability.name) ?? 'Unnamed ability';
    const damageBase = toString(ability.damageBase);
    if (ability.primaryCategory === 'damage' && damageBase) {
      actions.push({
        kind: 'characterAbility',
        id: toString(ability.id),
        name,
        damageFormula: damageBase,
        damageType: toDamageType(ability.damageType),
        staminaCost: Math.max(0, toNumber(ability.totalCost, 0)),
        toHitModifier: toNumber(ability.toHitModifier, 0),
      });
    } else {
      capabilityGaps.push({
        code: 'unsupportedCharacterAbility',
        severity: 'warning',
        participantId: profile.id,
        participantName: profile.name,
        message: `${name} is not machine-readable for the simulator yet.`,
      });
    }
  }

  if (actions.length === 0) {
    const weapon = equippedWeapon(profile.inventory);
    actions.push({
      kind: 'basicFallback',
      name: weapon?.name ?? 'Basic fallback attack',
      damageFormula: weapon?.weaponStats.damage ?? '1d4',
      damageType: 'Normal',
      staminaCost: 2,
      toHitModifier: 0,
    });
    capabilityGaps.push({
      code: 'characterFallbackAttackUsed',
      severity: 'warning',
      participantId: profile.id,
      participantName: profile.name,
      message: weapon
        ? `${profile.name} has no supported damage ability; using equipped weapon ${weapon.name} as fallback.`
        : `${profile.name} has no supported damage ability; using a basic fallback attack.`,
    });
  }

  return { actions, capabilityGaps };
}

const isSupportedMonsterAttack = (attack: Attack): boolean => Boolean(attack.damage);

function mapMonsterAttack(attack: Attack): SimulationAction {
  return {
    kind: 'monsterAttack',
    name: attack.name,
    toHit: attack.toHit,
    damageFormula: attack.damage,
    damageType: attack.damageType ?? 'Normal',
    exertion: attack.exertion,
  };
}

export function mapMonsterActions(monster: Pick<Monster, 'name' | 'attacks' | 'specialAbilities'>, participantId: string): {
  actions: SimulationAction[];
  capabilityGaps: SimulatorCapabilityGap[];
} {
  const actions: SimulationAction[] = [];
  const capabilityGaps: SimulatorCapabilityGap[] = [];

  for (const attack of monster.attacks) {
    if (isSupportedMonsterAttack(attack)) {
      actions.push(mapMonsterAttack(attack));
    } else {
      capabilityGaps.push({
        code: 'unsupportedMonsterAttack',
        severity: 'warning',
        participantId,
        participantName: monster.name,
        message: `${attack.name} has no supported damage formula and is skipped.`,
      });
    }
  }

  for (const ability of monster.specialAbilities ?? []) {
    capabilityGaps.push({
      code: 'unsupportedMonsterSpecialAbility',
      severity: 'warning',
      participantId,
      participantName: monster.name,
      message: `${ability} is not machine-readable for the simulator yet.`,
    });
  }

  return { actions, capabilityGaps };
}