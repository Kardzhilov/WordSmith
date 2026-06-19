import type { SimulationAction, SimulationParticipant, SimulationTeam } from './types';
import { resolveDamage } from './damage';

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

const hasLivingTeam = (states: MutableState[], team: SimulationTeam): boolean => (
  states.some((state) => state.participant.team === team && isAlive(state))
);

const chooseTarget = (states: MutableState[], attacker: MutableState): MutableState | undefined => (
  states.find((state) => state.participant.team !== attacker.participant.team && isAlive(state))
);

const livingOpponents = (states: MutableState[], attacker: MutableState): MutableState[] => (
  states.filter((state) => state.participant.team !== attacker.participant.team && isAlive(state))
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

function chooseTargetAndAction(states: MutableState[], attacker: MutableState): { target: MutableState; action: SimulationAction } | undefined {
  const opponents = livingOpponents(states, attacker);
  const payableActions = attacker.participant.actions.filter((action) => actionCost(action) <= attacker.stamina);
  for (const target of opponents) {
    const usefulAction = payableActions.find((action) => canDamage(action, target));
    if (usefulAction) return { target, action: usefulAction };
  }
  const target = opponents[0];
  const action = payableActions[0];
  return target && action ? { target, action } : undefined;
}

const actionDamageFormula = (action: SimulationAction): string | undefined => {
  if (action.kind === 'monsterAttack') return action.damageFormula;
  return action.damageFormula;
};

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
      if (!hasLivingTeam(states, 'party') || !hasLivingTeam(states, 'enemy')) break;
      for (let actionIndex = 0; actionIndex < Math.max(1, state.participant.actionsPerTurn); actionIndex += 1) {
        if (!hasLivingTeam(states, 'party') || !hasLivingTeam(states, 'enemy')) break;
        const targetAndAction = chooseTargetAndAction(states, state);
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

    if (!hasLivingTeam(states, 'party') || !hasLivingTeam(states, 'enemy')) break;
  }

  const partyAlive = hasLivingTeam(states, 'party');
  const enemyAlive = hasLivingTeam(states, 'enemy');
  const winningTeam: SimulationTeam | 'draw' = partyAlive && !enemyAlive ? 'party' : enemyAlive && !partyAlive ? 'enemy' : 'draw';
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