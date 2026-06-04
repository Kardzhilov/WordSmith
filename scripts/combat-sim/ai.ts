
import type { SimCombatant, SimAttack, PlannedAction } from './types.js';
import { getActionCount, getCatchBreathAmount, UNARMED_ATTACK, ACTION_COSTS } from './actions.js';
import { averageDice } from './dice.js';


function estimateHitChance(hitModifier: number, targetDefense: number): number {
  const needed = targetDefense - hitModifier;
  const chance = (100 - needed + 1) / 100;
  return Math.min(0.95, Math.max(0.05, chance));
}

function effectiveDPS(attack: SimAttack, targetDefense: number): number {
  if (attack.cost <= 0) return 0;
  const hitChance = attack.autoHit ? 1.0 : estimateHitChance(attack.hitModifier, targetDefense);
  const avgDamage = averageDice(attack.damage);
  return (hitChance * avgDamage) / attack.cost;
}


function selectTarget(enemies: SimCombatant[], allCombatants: SimCombatant[]): number {
  let bestTarget: SimCombatant | undefined;
  let lowestHP = Infinity;

  for (const enemy of enemies) {
    if (enemy.status === 'dead') continue;
    const hpScore = enemy.status === 'active' ? enemy.currentHealth : enemy.currentHealth + 10000;
    if (hpScore < lowestHP) {
      lowestHP = hpScore;
      bestTarget = enemy;
    }
  }

  if (!bestTarget) return -1;
  return allCombatants.indexOf(bestTarget);
}

function getAoETargets(enemies: SimCombatant[], allCombatants: SimCombatant[]): number[] {
  return enemies
    .filter(e => e.status !== 'dead')
    .map(e => allCombatants.indexOf(e));
}


interface ScoredAttack {
  type: 'attack' | 'unarmed_attack';
  attackIndex: number;
  dps: number;
  cost: number;
}

function findBestAttack(
  combatant: SimCombatant,
  targetDefense: number,
  staminaBudget: number
): ScoredAttack | null {
  const candidates: ScoredAttack[] = [];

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

  if (ACTION_COSTS.unarmedAttack <= staminaBudget) {
    candidates.push({
      type: 'unarmed_attack',
      attackIndex: -1,
      dps: effectiveDPS(UNARMED_ATTACK, targetDefense),
      cost: ACTION_COSTS.unarmedAttack,
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.dps - a.dps);
  return candidates[0];
}


interface ScoredAbility {
  abilityIndex: number;
  dps: number;
  cost: number;
  isAoE: boolean;
}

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


export function decideTurnActions(
  combatant: SimCombatant,
  allCombatants: SimCombatant[],
  enemies: SimCombatant[]
): PlannedAction[] {
  if (combatant.monsterActions > 0) {
    return decideMonsterTurnActions(combatant, allCombatants, enemies);
  }

  const actions: PlannedAction[] = [];
  let actionsRemaining = getActionCount(combatant.currentStamina);
  let staminaRemaining = combatant.currentStamina;

  if (actionsRemaining <= 0) {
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

  const cheapestAttackCost = Math.min(
    ACTION_COSTS.unarmedAttack,
    ...combatant.attacks.map(a => a.cost)
  );
  const staminaAfterOneAttack = staminaRemaining - cheapestAttackCost;
  const actionsNextTurnIfAttack = getActionCount(staminaAfterOneAttack);

  if (actionsNextTurnIfAttack <= 0 && actionsRemaining <= 2) {
    actions.push({ type: 'catch_breath' });
    const recovery = getCatchBreathAmount(combatant.maxStamina, combatant.caughtBreathLastTurn);
    staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
    actionsRemaining--;

    if (actionsRemaining <= 0) return actions;
  }

  const hpPercent = combatant.currentHealth / combatant.maxHealth;
  if (hpPercent < 0.25 && livingEnemies.length >= 2 && staminaRemaining >= ACTION_COSTS.defend) {
    actions.push({ type: 'defend' });
    staminaRemaining -= ACTION_COSTS.defend;
    actionsRemaining--;

    if (actionsRemaining <= 0) return actions;
  }

  while (actionsRemaining > 0) {
    const currentTarget = allCombatants[primaryTargetIdx];
    const targetIdx = currentTarget.status === 'dead'
      ? selectTarget(livingEnemies.filter(e => e.status !== 'dead'), allCombatants)
      : primaryTargetIdx;

    if (targetIdx === -1) break; // All enemies dead

    const target = allCombatants[targetIdx];

    const bestAttack = findBestAttack(combatant, target.defense, staminaRemaining);
    const numAlive = livingEnemies.filter(e => e.status !== 'dead').length;
    const bestAbility = findBestAbility(combatant, target.defense, numAlive, staminaRemaining);

    const shouldReserve = target.currentHealth > 5
      && getActionCount(staminaRemaining - (bestAttack?.cost ?? 0)) <= 0;

    if (shouldReserve && actionsRemaining > 1) {
      actions.push({ type: 'catch_breath' });
      const recovery = getCatchBreathAmount(combatant.maxStamina, actions.some(a => a.type === 'catch_breath'));
      staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
      actionsRemaining--;
      continue;
    }

    if (bestAbility && (!bestAttack || bestAbility.dps > bestAttack.dps)) {
      const abilityAction: PlannedAction = {
        type: 'special_ability',
        attackIndex: bestAbility.abilityIndex,
        targetIndex: targetIdx,
      };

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

    actions.push({ type: 'catch_breath' });
    const recovery = getCatchBreathAmount(combatant.maxStamina, combatant.caughtBreathLastTurn);
    staminaRemaining = Math.min(combatant.maxStamina, staminaRemaining + recovery);
    actionsRemaining--;
  }

  return actions;
}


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

  const hpPercent = combatant.currentHealth / combatant.maxHealth;
  if (hpPercent < 0.25 && livingEnemies.length >= 2) {
    actions.push({ type: 'defend' });
    actionsRemaining--;
    if (actionsRemaining <= 0) return actions;
  }

  while (actionsRemaining > 0) {
    const currentTarget = allCombatants[primaryTargetIdx];
    const targetIdx = currentTarget.status === 'dead'
      ? selectTarget(livingEnemies.filter(e => e.status !== 'dead'), allCombatants)
      : primaryTargetIdx;

    if (targetIdx === -1) break;

    const target = allCombatants[targetIdx];

    const bestAttack = findBestAttack(combatant, target.defense, combatant.currentStamina);

    if (bestAttack) {
      actions.push({
        type: bestAttack.type === 'unarmed_attack' ? 'unarmed_attack' : 'attack',
        attackIndex: bestAttack.attackIndex,
        targetIndex: targetIdx,
      });
      actionsRemaining--;
    } else {
      break;
    }
  }

  return actions;
}
