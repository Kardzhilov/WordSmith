import type { SimulationAction, SimulationParticipant, SimulationTeam } from './types';
import { resolveDamage } from './damage';
import { resolveHit } from './toHit';
import { areHostile } from './hostility';
import { parseToHit } from '../../utils/diceUtils';

export interface TrialParticipantOutcome {
  id: string;
  name: string;
  team: SimulationTeam;
  survived: boolean;
  deathRound: number | null;
  remainingHealth: number;
  remainingStamina: number;
  damageDealt: number;
  damageTaken: number;
  restCount: number;
}

export interface TrialEvent {
  type: 'attack' | 'rest' | 'death' | 'draw';
  round: number;
  participantId?: string;
  targetId?: string;
  damage?: number;
}

export interface SingleTrialInput {
  participants: SimulationParticipant[];
  maxRounds: number;
  random?: () => number;
}

export interface SingleTrialResult {
  winningTeam: SimulationTeam | 'draw';
  rounds: number;
  participants: TrialParticipantOutcome[];
  eventLog: TrialEvent[];
}

interface MutableState {
  participant: SimulationParticipant;
  health: number;
  stamina: number;
  deathRound: number | null;
  damageDealt: number;
  damageTaken: number;
  restCount: number;
}

const isAlive = (state: MutableState): boolean => state.health > 0;

/** Distinct team ids that still have at least one living member. */
const livingTeamIds = (states: MutableState[]): string[] => {
  const teams = new Set<string>();
  for (const state of states) {
    if (isAlive(state)) teams.add(state.participant.team);
  }
  return [...teams];
};

/** Combat continues while at least two distinct (mutually hostile) teams are still alive. */
const combatOngoing = (states: MutableState[]): boolean => livingTeamIds(states).length >= 2;

const chooseTarget = (states: MutableState[], attacker: MutableState): MutableState | undefined => (
  states.find((state) => areHostile(state.participant.team, attacker.participant.team) && isAlive(state))
);

const livingOpponents = (states: MutableState[], attacker: MutableState): MutableState[] => (
  states.filter((state) => areHostile(state.participant.team, attacker.participant.team) && isAlive(state))
);

/** Uniformly picks one item using the provided [0,1) source. */
const pickRandom = <T>(items: T[], random: () => number): T => (
  items[Math.min(items.length - 1, Math.floor(Math.max(0, Math.min(0.999999, random())) * items.length))]
);

const actionCost = (action: SimulationAction): number => (
  action.kind === 'monsterAttack' ? action.exertion : action.staminaCost
);

const chooseAction = (state: MutableState): SimulationAction | undefined => (
  state.participant.actions.find((action) => actionCost(action) <= state.stamina)
);

const canDamage = (action: SimulationAction, target: MutableState): boolean => (
  Boolean(actionDamageFormula(action)) && !target.participant.immunities.includes(action.damageType)
);

function chooseTargetAndAction(
  states: MutableState[],
  attacker: MutableState,
  random: () => number,
): { target: MutableState; action: SimulationAction } | undefined {
  const opponents = livingOpponents(states, attacker);
  if (opponents.length === 0) return undefined;
  const payableActions = attacker.participant.actions.filter((action) => actionCost(action) <= attacker.stamina);
  if (payableActions.length === 0) return undefined;

  // Prefer opponents we can actually damage (respecting immunities), then pick one at random so
  // survival rates reflect durability, not list position. Fall back to any opponent for a stalemate.
  const damageable = opponents.filter((target) => payableActions.some((action) => canDamage(action, target)));
  const target = pickRandom(damageable.length > 0 ? damageable : opponents, random);
  const action = payableActions.find((candidate) => canDamage(candidate, target)) ?? payableActions[0];
  return { target, action };
}

const actionDamageFormula = (action: SimulationAction): string | undefined => {
  if (action.kind === 'monsterAttack') return action.damageFormula;
  return action.damageFormula;
};

/** The attack's d100 to-hit: monster attacks parse their `toHit` string, characters use a flat modifier. */
const actionToHit = (action: SimulationAction): { modifier: number; autoHit: boolean } => (
  action.kind === 'monsterAttack'
    ? parseToHit(action.toHit)
    : { modifier: action.toHitModifier ?? 0, autoHit: false }
);

const restAmount = (state: MutableState): number => Math.max(3, Math.ceil(state.participant.maxStamina / 4));

function rest(state: MutableState, round: number, eventLog: TrialEvent[]): void {
  state.stamina = Math.min(state.participant.maxStamina, state.stamina + restAmount(state));
  state.restCount += 1;
  eventLog.push({ type: 'rest', round, participantId: state.participant.id });
}

function attack(attacker: MutableState, target: MutableState, action: SimulationAction, round: number, eventLog: TrialEvent[], random?: () => number): void {
  const formula = actionDamageFormula(action);
  if (!formula) {
    rest(attacker, round, eventLog);
    return;
  }

  attacker.stamina = Math.max(0, attacker.stamina - actionCost(action));

  const { modifier, autoHit } = actionToHit(action);
  const hit = resolveHit({ toHitModifier: modifier, autoHit, targetDefense: target.participant.defense, random });
  if (!hit.hit) {
    eventLog.push({ type: 'attack', round, participantId: attacker.participant.id, targetId: target.participant.id, damage: 0 });
    return;
  }

  const resolved = resolveDamage({ formula, damageType: action.damageType, target: target.participant, random });
  target.health = Math.max(0, target.health - resolved.damage);
  attacker.damageDealt += resolved.damage;
  target.damageTaken += resolved.damage;
  eventLog.push({ type: 'attack', round, participantId: attacker.participant.id, targetId: target.participant.id, damage: resolved.damage });
  if (target.health === 0 && target.deathRound === null) {
    target.deathRound = round;
    eventLog.push({ type: 'death', round, participantId: target.participant.id });
  }
}

export function runSingleTrial({ participants, maxRounds, random }: SingleTrialInput): SingleTrialResult {
  const states: MutableState[] = participants.map((participant) => ({
    participant,
    health: participant.currentHealth,
    stamina: participant.currentStamina,
    deathRound: null,
    damageDealt: 0,
    damageTaken: 0,
    restCount: 0,
  }));
  const eventLog: TrialEvent[] = [];
  let finalRound = 0;

  for (let round = 1; round <= maxRounds; round += 1) {
    finalRound = round;
    for (const state of states) {
      if (!isAlive(state)) continue;
      if (!combatOngoing(states)) break;
      for (let actionIndex = 0; actionIndex < Math.max(1, state.participant.actionsPerTurn); actionIndex += 1) {
        if (!combatOngoing(states)) break;
        const targetAndAction = chooseTargetAndAction(states, state, random ?? Math.random);
        if (!targetAndAction) {
          const target = chooseTarget(states, state);
          if (!target) break;
          const action = chooseAction(state);
          if (!action) {
            rest(state, round, eventLog);
            break;
          }
          attack(state, target, action, round, eventLog, random);
          continue;
        }
        if (!targetAndAction.action) {
          rest(state, round, eventLog);
          break;
        }
        attack(state, targetAndAction.target, targetAndAction.action, round, eventLog, random);
      }
    }

    if (!combatOngoing(states)) break;
  }

  const survivingTeams = livingTeamIds(states);
  const winningTeam: SimulationTeam | 'draw' = survivingTeams.length === 1 ? survivingTeams[0] : 'draw';
  if (winningTeam === 'draw') eventLog.push({ type: 'draw', round: finalRound });

  return {
    winningTeam,
    rounds: finalRound,
    participants: states.map((state) => ({
      id: state.participant.id,
      name: state.participant.name,
      team: state.participant.team,
      survived: isAlive(state),
      deathRound: state.deathRound,
      remainingHealth: state.health,
      remainingStamina: state.stamina,
      damageDealt: state.damageDealt,
      damageTaken: state.damageTaken,
      restCount: state.restCount,
    })),
    eventLog,
  };
}