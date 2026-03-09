/**
 * Battle simulation loop: orchestrates a full combat encounter between
 * a party and a group of enemies.
 *
 * Each battle clones all combatants, rolls initiative (d100, lowest first),
 * then iterates rounds until one side is entirely down/dead or a max-round
 * limit is reached (draw).
 *
 * @module simulation
 */

import type {
  SimCombatant,
  BattleResult,
  CombatantResult,
  Side,
} from './types.js';
import { cloneCombatant } from './combatant.js';
import { getActionCount, getCatchBreathAmount, ACTION_COSTS, UNARMED_ATTACK } from './actions.js';
import { resolveAttack, resolveSpecialAbility, performDeathSave, tickStatusEffects, isIncapacitated } from './combat.js';
import { decideTurnActions } from './ai.js';
import { rollD100, rollDice } from './dice.js';

/** Maximum rounds before a battle is declared a draw. */
const MAX_ROUNDS = 100;

// ---------------------------------------------------------------------------
// Per-combatant tracking during a battle
// ---------------------------------------------------------------------------

interface CombatantTracker {
  combatant: SimCombatant;
  damageDealt: number;
  damageTaken: number;
  hitsLanded: number;
  hitsMissed: number;
  abilitiesUsed: number;
  timesUnconscious: number;
  initiative: number;
}

// ---------------------------------------------------------------------------
// Initiative
// ---------------------------------------------------------------------------

/**
 * Roll initiative for all combatants: d100 each, sorted ascending (lowest first).
 *
 * @param trackers - All combatant trackers
 */
function rollInitiative(trackers: CombatantTracker[]): void {
  for (const t of trackers) {
    t.initiative = rollD100();
  }
  // Sort ascending — lowest roll goes first
  trackers.sort((a, b) => a.initiative - b.initiative);
}

// ---------------------------------------------------------------------------
// Side status checks
// ---------------------------------------------------------------------------

/**
 * Check if an entire side has been eliminated (all dead or unconscious).
 *
 * @param trackers - All trackers
 * @param side - The side to check
 * @returns true if the side has no active combatants
 */
function isSideDown(trackers: CombatantTracker[], side: Side): boolean {
  return trackers
    .filter(t => t.combatant.side === side)
    .every(t => t.combatant.status === 'dead' || t.combatant.status === 'unconscious' || t.combatant.status === 'stable');
}

// ---------------------------------------------------------------------------
// Turn execution
// ---------------------------------------------------------------------------

/**
 * Execute a single combatant's turn.
 *
 * @param tracker - The active combatant's tracker
 * @param allTrackers - All trackers for target lookup
 * @param allCombatants - All combatants (flat array matching tracker order)
 * @param logLines - Mutable log array for verbose output
 */
function executeTurn(
  tracker: CombatantTracker,
  allTrackers: CombatantTracker[],
  allCombatants: SimCombatant[],
  logLines: string[]
): void {
  const combatant = tracker.combatant;

  // Reset per-turn state
  combatant.isDefending = false;

  // Death save for unconscious/stable characters (monsters die instantly — no saves)
  if (combatant.sourceType === 'character' && (combatant.status === 'unconscious' || combatant.status === 'stable')) {
    const saveResult = performDeathSave(combatant);
    logLines.push(`  [Death Save] ${saveResult}`);
    if (combatant.status === 'unconscious' || combatant.status === 'stable' || combatant.status === 'dead') {
      return;
    }
    // If they regained consciousness, they still act this turn (with limited stamina)
  }

  // Skip if incapacitated by status effect
  if (isIncapacitated(combatant)) {
    logLines.push(`  ${combatant.name} is incapacitated by status effects`);
    tickStatusEffects(combatant);
    return;
  }

  // Monster exhaustion check: after the first turn, accumulate rest-check
  // pressure and roll d100. If the roll exceeds the accumulated rest check,
  // the monster is forced to rest (skip turn) and the counter resets.
  if (combatant.sourceType === 'monster' && combatant.exhaustionIncrement > 0) {
    combatant.turnsElapsed++;

    if (combatant.turnsElapsed > 1) {
      combatant.currentRestCheck += combatant.exhaustionIncrement;
      const exhaustionRoll = rollD100();

      if (exhaustionRoll > combatant.currentRestCheck) {
        logLines.push(`  ${combatant.name} exhaustion check: rolled ${exhaustionRoll} vs ${combatant.currentRestCheck} — EXHAUSTED, forced to rest`);
        combatant.currentRestCheck = combatant.baseRestCheck;
        tickStatusEffects(combatant);
        return;
      }
      logLines.push(`  ${combatant.name} exhaustion check: rolled ${exhaustionRoll} vs ${combatant.currentRestCheck} — OK`);
    }
  }

  // Determine enemies
  const enemies = allCombatants.filter(c => c.side !== combatant.side);

  // Get AI decisions
  const plannedActions = decideTurnActions(combatant, allCombatants, enemies);

  let didCatchBreath = false;

  for (const action of plannedActions) {
    // Re-check: if all enemies are down mid-turn, stop
    if (enemies.every(e => e.status === 'dead')) break;

    switch (action.type) {
      case 'catch_breath': {
        const amount = getCatchBreathAmount(combatant.maxStamina, combatant.caughtBreathLastTurn);
        combatant.currentStamina = Math.min(combatant.maxStamina, combatant.currentStamina + amount);
        didCatchBreath = true;
        logLines.push(`  ${combatant.name} catches breath (+${amount} stamina, now ${combatant.currentStamina})`);
        break;
      }

      case 'defend': {
        combatant.isDefending = true;
        combatant.currentStamina = Math.max(0, combatant.currentStamina - ACTION_COSTS.defend);
        logLines.push(`  ${combatant.name} defends (+${combatant.hasShield ? combatant.shieldDefense * 2 : 10} defence)`);
        break;
      }

      case 'unarmed_attack': {
        if (action.targetIndex === undefined) break;
        const target = allCombatants[action.targetIndex];
        if (target.status === 'dead') break;

        combatant.currentStamina = Math.max(0, combatant.currentStamina - ACTION_COSTS.unarmedAttack);
        const outcome = resolveAttack(combatant, target, UNARMED_ATTACK);

        const targetTracker = allTrackers[action.targetIndex];
        if (outcome.hit) {
          tracker.hitsLanded++;
          tracker.damageDealt += outcome.damageDealt;
          targetTracker.damageTaken += outcome.damageDealt;
          if (outcome.targetKnockedOut) targetTracker.timesUnconscious++;
          logLines.push(`  ${combatant.name} punches ${target.name}: HIT (${outcome.roll} vs ${outcome.targetDefense}) for ${outcome.damageDealt} dmg → ${target.currentHealth}/${target.maxHealth} HP`);
        } else {
          tracker.hitsMissed++;
          logLines.push(`  ${combatant.name} punches ${target.name}: MISS (${outcome.roll} vs ${outcome.targetDefense})`);
        }
        break;
      }

      case 'attack': {
        if (action.targetIndex === undefined || action.attackIndex === undefined) break;
        const target = allCombatants[action.targetIndex];
        if (target.status === 'dead') break;

        const attack = combatant.attacks[action.attackIndex];
        if (!attack) break;

        combatant.currentStamina = Math.max(0, combatant.currentStamina - attack.cost);
        const outcome = resolveAttack(combatant, target, attack);

        const targetTracker = allTrackers[action.targetIndex];
        if (outcome.hit) {
          tracker.hitsLanded++;
          tracker.damageDealt += outcome.damageDealt;
          targetTracker.damageTaken += outcome.damageDealt;
          if (outcome.targetKnockedOut) targetTracker.timesUnconscious++;
          logLines.push(`  ${combatant.name} uses ${attack.name} on ${target.name}: HIT (${outcome.roll} vs ${outcome.targetDefense}) for ${outcome.damageDealt} dmg → ${target.currentHealth}/${target.maxHealth} HP`);
        } else {
          tracker.hitsMissed++;
          logLines.push(`  ${combatant.name} uses ${attack.name} on ${target.name}: MISS (${outcome.roll} vs ${outcome.targetDefense})`);
        }
        break;
      }

      case 'special_ability': {
        if (action.targetIndex === undefined || action.attackIndex === undefined) break;
        const ability = combatant.specialAbilities[action.attackIndex];
        if (!ability) break;

        // Build target list
        const targets: SimCombatant[] = [allCombatants[action.targetIndex]];
        if (action.extraTargetIndices) {
          for (const idx of action.extraTargetIndices) {
            if (allCombatants[idx].status !== 'dead') {
              targets.push(allCombatants[idx]);
            }
          }
        }

        const outcomes = resolveSpecialAbility(combatant, targets, ability);
        tracker.abilitiesUsed++;

        for (let i = 0; i < outcomes.length; i++) {
          const outcome = outcomes[i];
          const target = targets[i];
          const targetIdx = allCombatants.indexOf(target);
          const targetTracker = allTrackers[targetIdx];

          if (outcome.hit) {
            tracker.hitsLanded++;
            tracker.damageDealt += outcome.damageDealt;
            targetTracker.damageTaken += outcome.damageDealt;
            if (outcome.targetKnockedOut) targetTracker.timesUnconscious++;
            logLines.push(`  ${combatant.name} uses ${ability.name} on ${target.name}: HIT (${outcome.roll} vs ${outcome.targetDefense}) for ${outcome.damageDealt} dmg → ${target.currentHealth}/${target.maxHealth} HP`);
          } else {
            tracker.hitsMissed++;
            logLines.push(`  ${combatant.name} uses ${ability.name} on ${target.name}: MISS (${outcome.roll} vs ${outcome.targetDefense})`);
          }
        }
        break;
      }
    }
  }

  // Track catch-breath continuity for next turn
  combatant.caughtBreathLastTurn = didCatchBreath;

  // Tick status effects at end of turn
  tickStatusEffects(combatant);
}

// ---------------------------------------------------------------------------
// Main battle simulation
// ---------------------------------------------------------------------------

/**
 * Simulate a single battle between a party and a group of enemies.
 *
 * @param partyTemplates - Template combatants for the party side
 * @param enemyTemplates - Template combatants for the enemy side
 * @param verbose - If true, collect a round-by-round log
 * @returns The battle result including winner, rounds, and per-combatant stats
 */
export function simulateBattle(
  partyTemplates: SimCombatant[],
  enemyTemplates: SimCombatant[],
  verbose = false
): BattleResult {
  // Clone all combatants for this battle
  const trackers: CombatantTracker[] = [];

  for (const template of partyTemplates) {
    const combatant = cloneCombatant(template);
    // Ensure fresh state
    combatant.currentHealth = combatant.maxHealth;
    combatant.currentStamina = combatant.maxStamina;
    combatant.status = 'active';
    combatant.deathSaveSuccesses = 0;
    combatant.deathSaveFailures = 0;
    combatant.consecutiveFailures = 0;
    combatant.isDefending = false;
    combatant.caughtBreathLastTurn = false;
    combatant.statusEffects = [];
    if (combatant.sourceType === 'monster') {
      combatant.currentRestCheck = combatant.baseRestCheck;
      combatant.turnsElapsed = 0;
    }

    trackers.push({
      combatant,
      damageDealt: 0,
      damageTaken: 0,
      hitsLanded: 0,
      hitsMissed: 0,
      abilitiesUsed: 0,
      timesUnconscious: 0,
      initiative: 0,
    });
  }

  for (const template of enemyTemplates) {
    const combatant = cloneCombatant(template);
    combatant.currentHealth = combatant.maxHealth;
    combatant.currentStamina = combatant.maxStamina;
    combatant.status = 'active';
    combatant.deathSaveSuccesses = 0;
    combatant.deathSaveFailures = 0;
    combatant.consecutiveFailures = 0;
    combatant.isDefending = false;
    combatant.caughtBreathLastTurn = false;
    combatant.statusEffects = [];
    if (combatant.sourceType === 'monster') {
      combatant.currentRestCheck = combatant.baseRestCheck;
      combatant.turnsElapsed = 0;
    }

    trackers.push({
      combatant,
      damageDealt: 0,
      damageTaken: 0,
      hitsLanded: 0,
      hitsMissed: 0,
      abilitiesUsed: 0,
      timesUnconscious: 0,
      initiative: 0,
    });
  }

  // Roll initiative
  rollInitiative(trackers);

  const allCombatants = trackers.map(t => t.combatant);
  const logLines: string[] = [];
  let round = 0;

  // Battle loop
  while (round < MAX_ROUNDS) {
    round++;
    if (verbose) logLines.push(`\n--- Round ${round} ---`);

    for (const tracker of trackers) {
      const combatant = tracker.combatant;

      // Skip dead combatants entirely
      if (combatant.status === 'dead') continue;

      if (verbose) {
        logLines.push(`${combatant.name} (${combatant.side}) — HP: ${combatant.currentHealth}/${combatant.maxHealth}, Stamina: ${combatant.currentStamina}/${combatant.maxStamina}, Status: ${combatant.status}`);
      }

      executeTurn(tracker, trackers, allCombatants, verbose ? logLines : []);

      // Check if either side is fully down after this turn
      if (isSideDown(trackers, 'party') || isSideDown(trackers, 'enemies')) {
        break;
      }
    }

    // Check win conditions at end of round
    const partyDown = isSideDown(trackers, 'party');
    const enemiesDown = isSideDown(trackers, 'enemies');

    if (partyDown && enemiesDown) break; // Draw
    if (partyDown || enemiesDown) break;  // One side wins
  }

  // Determine winner
  const partyDown = isSideDown(trackers, 'party');
  const enemiesDown = isSideDown(trackers, 'enemies');

  let winner: Side | 'draw';
  if (partyDown && enemiesDown) {
    winner = 'draw';
  } else if (enemiesDown) {
    winner = 'party';
  } else if (partyDown) {
    winner = 'enemies';
  } else {
    winner = 'draw'; // Max rounds reached
  }

  // Build per-combatant results
  const combatantResults: CombatantResult[] = trackers.map(t => ({
    name: t.combatant.name,
    side: t.combatant.side,
    sourceType: t.combatant.sourceType,
    damageDealt: t.damageDealt,
    damageTaken: t.damageTaken,
    hitsLanded: t.hitsLanded,
    hitsMissed: t.hitsMissed,
    abilitiesUsed: t.abilitiesUsed,
    timesUnconscious: t.timesUnconscious,
    finalStatus: t.combatant.status,
    healthRemaining: t.combatant.currentHealth,
    staminaRemaining: t.combatant.currentStamina,
  }));

  if (verbose && logLines.length > 0) {
    logLines.push(`\n=== Battle Result: ${winner === 'draw' ? 'DRAW' : `${winner.toUpperCase()} WINS`} in ${round} rounds ===\n`);
    console.log(logLines.join('\n'));
  }

  return { winner, rounds: round, combatantResults };
}
