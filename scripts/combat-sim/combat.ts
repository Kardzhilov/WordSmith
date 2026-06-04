
import type { SimCombatant, SimAttack, SimSpecialAbility } from './types.js';
import { rollD100, rollD10, rollDice } from './dice.js';


export interface AttackOutcome {
  hit: boolean;
  roll: number;
  targetDefense: number;
  damageDealt: number;
  targetKnockedOut: boolean;
  targetKilled: boolean;
}


export function resolveAttack(
  _attacker: SimCombatant,
  target: SimCombatant,
  attack: SimAttack
): AttackOutcome {
  const effectiveDefense = getEffectiveDefense(target);

  let hit: boolean;
  let roll: number;

  if (attack.autoHit) {
    hit = true;
    roll = 100; // Symbolic — auto-hits bypass the roll
  } else {
    roll = rollD100() + attack.hitModifier;
    hit = roll >= effectiveDefense;
  }

  let damageDealt = 0;
  let targetKnockedOut = false;
  let targetKilled = false;

  if (hit) {
    damageDealt = rollDice(attack.damage);
    const result = applyDamage(target, damageDealt);
    targetKnockedOut = result.knockedOut;
    targetKilled = result.killed;
  }

  return { hit, roll, targetDefense: effectiveDefense, damageDealt, targetKnockedOut, targetKilled };
}

export function resolveSpecialAbility(
  attacker: SimCombatant,
  targets: SimCombatant[],
  ability: SimSpecialAbility
): AttackOutcome[] {
  const outcomes: AttackOutcome[] = [];

  for (const target of targets) {
    const effectiveDefense = getEffectiveDefense(target);
    const roll = rollD100() + ability.hitModifier;
    const hit = roll >= effectiveDefense;

    let damageDealt = 0;
    let targetKnockedOut = false;
    let targetKilled = false;

    if (hit) {
      if (ability.damage) {
        damageDealt = rollDice(ability.damage);
      }
      const result = applyDamage(target, damageDealt);
      targetKnockedOut = result.knockedOut;
      targetKilled = result.killed;

      if (ability.conditions.length > 0 && ability.duration > 0) {
        for (const condition of ability.conditions) {
          target.statusEffects.push({
            name: condition,
            remainingRounds: ability.duration,
          });
        }
      }
    }

    outcomes.push({ hit, roll, targetDefense: effectiveDefense, damageDealt, targetKnockedOut, targetKilled });
  }

  attacker.currentStamina = Math.max(0, attacker.currentStamina - ability.totalCost);

  return outcomes;
}


function getEffectiveDefense(target: SimCombatant): number {
  let defense = target.defense;

  if (target.isDefending) {
    if (target.hasShield) {
      defense += target.shieldDefense * 2;
    } else {
      defense += 10;
    }
  }

  if (target.statusEffects.some(e => e.name.toLowerCase() === 'weakness')) {
    defense -= 10;
  }

  if (target.statusEffects.some(e => e.name.toLowerCase() === 'lower defense')) {
    defense -= 15;
  }

  return Math.max(0, defense);
}


export function applyDamage(
  target: SimCombatant,
  amount: number
): { knockedOut: boolean; killed: boolean } {
  if (amount <= 0) {
    return { knockedOut: false, killed: false };
  }

  if (target.status === 'unconscious' || target.status === 'stable') {
    target.status = 'dead';
    target.currentHealth = 0;
    return { knockedOut: false, killed: true };
  }

  target.currentHealth = Math.max(0, target.currentHealth - amount);

  if (target.currentHealth <= 0) {
    target.currentHealth = 0;
    if (target.sourceType === 'monster') {
      target.status = 'dead';
      return { knockedOut: false, killed: true };
    }
    target.status = 'unconscious';
    target.deathSaveSuccesses = 0;
    target.deathSaveFailures = 0;
    target.consecutiveFailures = 0;
    return { knockedOut: true, killed: false };
  }

  return { knockedOut: false, killed: false };
}


export function performDeathSave(combatant: SimCombatant): string {
  if (combatant.status !== 'unconscious' && combatant.status !== 'stable') {
    return `${combatant.name} is not unconscious`;
  }

  const roll = rollD10();
  const threshold = combatant.sourceType === 'monster'
    ? combatant.currentRestCheck
    : combatant.regenerationRate;

  const success = roll <= threshold;

  if (success) {
    combatant.consecutiveFailures = 0;
    combatant.deathSaveSuccesses++;

    if (combatant.status === 'unconscious') {
      combatant.status = 'stable';
      return `${combatant.name} rolled ${roll} vs ${threshold} — stabilized`;
    }

    if (combatant.deathSaveSuccesses >= 3) {
      combatant.status = 'active';
      combatant.currentHealth = 1;
      combatant.currentStamina = Math.max(1, Math.floor(combatant.maxStamina / 4));
      combatant.deathSaveSuccesses = 0;
      combatant.deathSaveFailures = 0;
      return `${combatant.name} rolled ${roll} vs ${threshold} — regained consciousness (1 HP, ${combatant.currentStamina} stamina)`;
    }

    return `${combatant.name} rolled ${roll} vs ${threshold} — success (${combatant.deathSaveSuccesses}/3)`;
  }

  combatant.deathSaveFailures++;
  combatant.consecutiveFailures++;

  if (combatant.sourceType === 'monster') {
    combatant.currentRestCheck = Math.max(1, combatant.currentRestCheck - 1);
  }

  if (combatant.consecutiveFailures >= 10) {
    combatant.status = 'dead';
    return `${combatant.name} rolled ${roll} vs ${threshold} — 10 consecutive failures, DEAD`;
  }

  return `${combatant.name} rolled ${roll} vs ${threshold} — failure (${combatant.consecutiveFailures}/10 consecutive)`;
}


export function tickStatusEffects(combatant: SimCombatant): void {
  combatant.statusEffects = combatant.statusEffects.filter(effect => {
    if (effect.remainingRounds === -1) return true; // Indefinite
    effect.remainingRounds--;
    return effect.remainingRounds > 0;
  });
}

export function isIncapacitated(combatant: SimCombatant): boolean {
  const incapacitatingEffects = ['stun', 'sleep', 'immobilize', 'frightened'];
  return combatant.statusEffects.some(e =>
    incapacitatingEffects.includes(e.name.toLowerCase())
  );
}
