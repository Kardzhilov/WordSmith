/**
 * Tactical AI decision engine for the combat simulation.
 *
 * Decides what each combatant does on their turn based on a basic tactical
 * evaluation: stamina management, target selection (focus-fire low-HP enemies),
 * attack selection (best effective DPS), defend when low on health, and
 * special ability usage when it outperforms weapon attacks.
 *
 * @module ai
 */

import type { SimCombatant, SimAttack, PlannedAction } from './types.js';
import { getActionCount, getCatchBreathAmount, UNARMED_ATTACK, ACTION_COSTS } from './actions.js';
import { averageDice } from './dice.js';

// ---------------------------------------------------------------------------
// DPS estimation
// ---------------------------------------------------------------------------

/**
 * Estimate the hit chance of an attack against a target.
 * d100 + hitModifier >= defence → hit probability.
 * Clamped between 5% and 95% to model critical success/failure.
 *
 * @param hitModifier - The attacker's hit modifier
 * @param targetDefense - The target's effective defence
 * @returns Hit probability between 0.05 and 0.95
 */
function estimateHitChance(hitModifier: number, targetDefense: number): number {
  // Need to roll >= (targetDefense - hitModifier) on d100
  // Probability = (100 - (targetDefense - hitModifier) + 1) / 100
  const needed = targetDefense - hitModifier;
  const chance = (100 - needed + 1) / 100;
  return Math.min(0.95, Math.max(0.05, chance));
}

/**
 * Calculate effective DPS (damage per stamina) for an attack against a target.
 *
 * @param attack - The attack to evaluate
 * @param targetDefense - The target's defence
 * @returns Expected damage per stamina point spent
 */
function effectiveDPS(attack: SimAttack, targetDefense: number): number {
  if (attack.cost <= 0) return 0;
  const hitChance = attack.autoHit ? 1.0 : estimateHitChance(attack.hitModifier, targetDefense);
  const avgDamage = averageDice(attack.damage);
  return (hitChance * avgDamage) / attack.cost;
}

// ---------------------------------------------------------------------------
// Target selection
// ---------------------------------------------------------------------------

/**
 * Pick the best target: the living enemy with the lowest current HP (focus fire).
 *
 * @param enemies - All enemy combatants
 * @returns Index into the full combatants array of the chosen target, or -1
 */
function selectTarget(enemies: SimCombatant[], allCombatants: SimCombatant[]): number {
  let bestTarget: SimCombatant | undefined;
  let lowestHP = Infinity;

  for (const enemy of enemies) {
    if (enemy.status === 'dead') continue;
    // Prefer attacking active enemies, then unconscious/stable ones
    const hpScore = enemy.status === 'active' ? enemy.currentHealth : enemy.currentHealth + 10000;
    if (hpScore < lowestHP) {
      lowestHP = hpScore;
      bestTarget = enemy;
    }
  }

  if (!bestTarget) return -1;
  return allCombatants.indexOf(bestTarget);
}

/**
 * Get all valid (living, non-dead) enemy indices for AoE targeting.
 *
 * @param enemies - Enemy combatants
 * @param allCombatants - Full combatant array
 * @returns Array of indices into allCombatants
 */
function getAoETargets(enemies: SimCombatant[], allCombatants: SimCombatant[]): number[] {
  return enemies
    .filter(e => e.status !== 'dead')
    .map(e => allCombatants.indexOf(e));
}

// ---------------------------------------------------------------------------
// Best attack selection
// ---------------------------------------------------------------------------

interface ScoredAttack {
  type: 'attack' | 'unarmed_attack';
  attackIndex: number;
  dps: number;
  cost: number;
}

/**
 * Find the best attack available given current stamina and target defence.
 *
 * @param combatant - The attacking combatant
 * @param targetDefense - The target's defence value
 * @returns The best attack option, or null if none affordable
 */
function findBestAttack(
  combatant: SimCombatant,
  targetDefense: number,
  staminaBudget: number
): ScoredAttack | null {
  const candidates: ScoredAttack[] = [];

  // Score each weapon attack
  for (let i = 0; i < combatant.attacks.length; i++) {
    const attack = combatant.attacks[i];
    if (attack.cost <= staminaBudget) {
      candidates.push({
        type: 'attack',
        attackIndex: i,
        dps: effectiveDPS(attack, targetDefense),
        cost: attack.cost,
      });
    }
  }

  // Always consider unarmed
  if (ACTION_COSTS.unarmedAttack <= staminaBudget) {
    candidates.push({
      type: 'unarmed_attack',
      attackIndex: -1,
      dps: effectiveDPS(UNARMED_ATTACK, targetDefense),
      cost: ACTION_COSTS.unarmedAttack,
    });
  }

  if (candidates.length === 0) return null;

  // Pick highest DPS
  candidates.sort((a, b) => b.dps - a.dps);
  return candidates[0];
}

// ---------------------------------------------------------------------------
// Special ability evaluation
// ---------------------------------------------------------------------------

interface ScoredAbility {
  abilityIndex: number;
  dps: number;
  cost: number;
  isAoE: boolean;
}

/**
 * Evaluate special abilities and find if any outperform the best weapon attack.
 *
 * @param combatant - The combatant whose abilities to evaluate
 * @param targetDefense - Primary target's defence
 * @param numEnemiesAlive - Number of enemies still alive (for AoE value estimation)
 * @param staminaBudget - How much stamina the combatant can afford to spend
 * @returns Best ability option, or null
 */
function findBestAbility(
  combatant: SimCombatant,
  targetDefense: number,
  numEnemiesAlive: number,
  staminaBudget: number
): ScoredAbility | null {
  const candidates: ScoredAbility[] = [];

  for (let i = 0; i < combatant.specialAbilities.length; i++) {
    const ability = combatant.specialAbilities[i];
    if (ability.totalCost > staminaBudget) continue;
    if (!ability.damage) continue; // Skip non-damaging abilities for now in AI

    const hitChance = estimateHitChance(ability.hitModifier, targetDefense);
    const avgDamage = averageDice(ability.damage);
    const isAoE = (ability.areaOfEffect && ability.areaOfEffect !== 'Single') ?? false;

    // AoE multiplier: expected damage across multiple targets
    const targetMultiplier = isAoE ? Math.min(numEnemiesAlive, 3) : 1;
    const dps = (hitChance * avgDamage * targetMultiplier) / ability.totalCost;

    candidates.push({
      abilityIndex: i,
      dps,
      cost: ability.totalCost,
      isAoE: !!isAoE,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.dps - a.dps);
  return candidates[0];
}

// ---------------------------------------------------------------------------
// Main decision function
// ---------------------------------------------------------------------------

/**
 * Decide what actions a combatant takes on their turn.
 *
 * Tactical logic:
 * 1. If stamina is critically low (would get 0-1 actions next turn), catch breath.
 * 2. If HP < 25% and multiple enemies remain, spend one action defending.
 * 3. For each remaining action, compare best weapon attack vs best special ability
 *    and pick whichever has higher effective DPS.
 * 4. Ensure enough stamina is reserved so the combatant doesn't zero out next turn
 *    (unless finishing the fight is likely).
 *
 * @param combatant - The combatant deciding their turn
 * @param allCombatants - All combatants in the battle
 * @param enemies - Only the opposing side's combatants
 * @returns Array of planned actions for this turn
 */
export function decideTurnActions(
  combatant: SimCombatant,
  allCombatants: SimCombatant[],
  enemies: SimCombatant[]
): PlannedAction[] {
  // Monsters use a separate fixed-action path — no stamina management needed.
  if (combatant.monsterActions > 0) {
    return decideMonsterTurnActions(combatant, allCombatants, enemies);
  }

  const actions: PlannedAction[] = [];
  let actionsRemaining = getActionCount(combatant.currentStamina);
  let staminaRemaining = combatant.currentStamina;

  if (actionsRemaining <= 0) {
    // Stamina is fully depleted — catch breath so the combatant isn't stuck forever.
    if (staminaRemaining < combatant.maxStamina) {
      actions.push({ type: 'catch_breath' });
    }
    return actions;
  }

  const livingEnemies = enemies.filter(e => e.status !== 'dead');
  if (livingEnemies.length === 0) return actions;

  const primaryTargetIdx = selectTarget(livingEnemies, allCombatants);
  if (primaryTargetIdx === -1) return actions;

  const _primaryTarget = allCombatants[primaryTargetIdx];

  // --- Priority 1: Catch breath if stamina is critically low ---
  // If we'd have 0 or 1 actions next turn after spending minimum for one attack,
  // catch breath instead.
  const cheapestAttackCost = Math.min(
    ACTION_COSTS.unarmedAttack,
    ...combatant.attacks.map(a => a.cost)
  );
  const staminaAfterOneAttack = staminaRemaining - cheapestAttackCost;
  const actionsNextTurnIfAttack = getActionCount(staminaAfterOneAttack);

  if (actionsNextTurnIfAttack <= 0 && actionsRemaining <= 2) {
    // Catch breath — continued if last turn was also catch breath
    actions.push({ type: 'catch_breath' });
    const recovery = getCatchBreathAmount(combatant.maxStamina, combatant.caughtBreathLastTurn);
    staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
    actionsRemaining--;

    if (actionsRemaining <= 0) return actions;
  }

  // --- Priority 2: Defend if low HP and there are multiple enemies ---
  const hpPercent = combatant.currentHealth / combatant.maxHealth;
  if (hpPercent < 0.25 && livingEnemies.length >= 2 && staminaRemaining >= ACTION_COSTS.defend) {
    actions.push({ type: 'defend' });
    staminaRemaining -= ACTION_COSTS.defend;
    actionsRemaining--;

    if (actionsRemaining <= 0) return actions;
  }

  // --- Priority 3: Attack with remaining actions ---
  while (actionsRemaining > 0) {
    // Re-select target in case previous attacks killed the primary
    const currentTarget = allCombatants[primaryTargetIdx];
    const targetIdx = currentTarget.status === 'dead'
      ? selectTarget(livingEnemies.filter(e => e.status !== 'dead'), allCombatants)
      : primaryTargetIdx;

    if (targetIdx === -1) break; // All enemies dead

    const target = allCombatants[targetIdx];

    // Evaluate best weapon attack vs best special ability
    const bestAttack = findBestAttack(combatant, target.defense, staminaRemaining);
    const numAlive = livingEnemies.filter(e => e.status !== 'dead').length;
    const bestAbility = findBestAbility(combatant, target.defense, numAlive, staminaRemaining);

    // Check if we should reserve stamina for next turn
    // Don't fully deplete unless enemy is almost dead
    const shouldReserve = target.currentHealth > 5
      && getActionCount(staminaRemaining - (bestAttack?.cost ?? 0)) <= 0;

    if (shouldReserve && actionsRemaining > 1) {
      // Catch breath to not be helpless next turn
      actions.push({ type: 'catch_breath' });
      const recovery = getCatchBreathAmount(combatant.maxStamina, actions.some(a => a.type === 'catch_breath'));
      staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
      actionsRemaining--;
      continue;
    }

    // Choose ability over attack if it has higher DPS
    if (bestAbility && (!bestAttack || bestAbility.dps > bestAttack.dps)) {
      const abilityAction: PlannedAction = {
        type: 'special_ability',
        attackIndex: bestAbility.abilityIndex,
        targetIndex: targetIdx,
      };

      // Add AoE targets
      if (bestAbility.isAoE) {
        abilityAction.extraTargetIndices = getAoETargets(
          livingEnemies.filter(e => e.status !== 'dead'),
          allCombatants
        ).filter(i => i !== targetIdx);
      }

      actions.push(abilityAction);
      staminaRemaining -= bestAbility.cost;
      actionsRemaining--;
      continue;
    }

    if (bestAttack) {
      actions.push({
        type: bestAttack.type === 'unarmed_attack' ? 'unarmed_attack' : 'attack',
        attackIndex: bestAttack.attackIndex,
        targetIndex: targetIdx,
      });
      staminaRemaining -= bestAttack.cost;
      actionsRemaining--;
      continue;
    }

    // Can't afford any attack — catch breath
    actions.push({ type: 'catch_breath' });
    const recovery = getCatchBreathAmount(combatant.maxStamina, combatant.caughtBreathLastTurn);
    staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
    actionsRemaining--;
  }

  return actions;
}

// ---------------------------------------------------------------------------
// Monster-specific turn planning (fixed action count, no stamina management)
// ---------------------------------------------------------------------------

/**
 * Plan a monster's turn using its fixed action count.
 * Monsters don't manage stamina — they simply use all their actions to attack.
 * Defend if critically low HP, otherwise pick the best attack each action.
 */
function decideMonsterTurnActions(
  combatant: SimCombatant,
  allCombatants: SimCombatant[],
  enemies: SimCombatant[]
): PlannedAction[] {
  const actions: PlannedAction[] = [];
  let actionsRemaining = combatant.monsterActions;

  const livingEnemies = enemies.filter(e => e.status !== 'dead');
  if (livingEnemies.length === 0) return actions;

  const primaryTargetIdx = selectTarget(livingEnemies, allCombatants);
  if (primaryTargetIdx === -1) return actions;

  // Defend if very low HP and multiple enemies threaten
  const hpPercent = combatant.currentHealth / combatant.maxHealth;
  if (hpPercent < 0.25 && livingEnemies.length >= 2) {
    actions.push({ type: 'defend' });
    actionsRemaining--;
    if (actionsRemaining <= 0) return actions;
  }

  // Attack with all remaining actions
  while (actionsRemaining > 0) {
    const currentTarget = allCombatants[primaryTargetIdx];
    const targetIdx = currentTarget.status === 'dead'
      ? selectTarget(livingEnemies.filter(e => e.status !== 'dead'), allCombatants)
      : primaryTargetIdx;

    if (targetIdx === -1) break;

    const target = allCombatants[targetIdx];

    // Monsters have effectively unlimited stamina budget for attack selection
    const bestAttack = findBestAttack(combatant, target.defense, combatant.currentStamina);

    if (bestAttack) {
      actions.push({
        type: bestAttack.type === 'unarmed_attack' ? 'unarmed_attack' : 'attack',
        attackIndex: bestAttack.attackIndex,
        targetIndex: targetIdx,
      });
      actionsRemaining--;
    } else {
      // No attack affordable (shouldn't happen with 999 stamina, but be safe)
      break;
    }
  }

  return actions;
}
