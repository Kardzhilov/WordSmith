import type { DamageType } from '../../types/Monster';

export type SimulationTeam = 'party' | 'enemy';

export type SimulationParticipantSource =
  | { kind: 'characterProfile'; characterId: string }
  | { kind: 'linkedStatsFallback'; characterId: string }
  | { kind: 'monster'; name: string; rank: string; sourceFile?: string; customMonsterId?: string };

export type SimulationAction =
  | {
      kind: 'characterAbility';
      id?: string;
      name: string;
      damageFormula: string;
      damageType: DamageType;
      staminaCost: number;
    }
  | {
      kind: 'basicFallback';
      name: string;
      damageFormula: string;
      damageType: DamageType;
      staminaCost: number;
    }
  | {
      kind: 'monsterAttack';
      name: string;
      toHit: string;
      damageFormula?: string;
      damageType: DamageType;
      exertion: number;
    };

export interface SimulationParticipant {
  id: string;
  name: string;
  team: SimulationTeam;
  source: SimulationParticipantSource;
  level?: number;
  maxHealth: number;
  currentHealth: number;
  maxStamina: number;
  currentStamina: number;
  defense: number;
  regenerationRate: number;
  speed: number;
  actionsPerTurn: number;
  restCheck?: number;
  immunities: DamageType[];
  weaknesses: DamageType[];
  resistances: DamageType[];
  actions: SimulationAction[];
}

export interface SimulatorCapabilityGap {
  code:
    | 'linkedStatsFallbackUsed'
    | 'unsupportedCharacterAbility'
    | 'characterFallbackAttackUsed'
    | 'unsupportedMonsterSpecialAbility'
    | 'unsupportedMonsterAttack'
    | 'unsupportedDamageFormula';
  severity: 'info' | 'warning' | 'error';
  participantId: string;
  participantName: string;
  message: string;
}