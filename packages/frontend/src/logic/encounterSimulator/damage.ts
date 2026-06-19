import type { DamageType } from '../../types/Monster';
import type { SimulationParticipant, SimulatorCapabilityGap } from './types';

type RollDie = (sides: number) => number;
type RandomSource = () => number;

export interface ResolveDamageInput {
  formula: string;
  damageType?: DamageType;
  target: SimulationParticipant;
  rollDie?: RollDie;
  random?: RandomSource;
}

export interface ResolveDamageResult {
  damage: number;
  damageType: DamageType;
  rawDamage: number;
  postDefenseDamage: number;
  capabilityGaps: SimulatorCapabilityGap[];
}

const defaultRandom: RandomSource = () => Math.random();
const rollFromRandom = (random: RandomSource): RollDie => (sides) => Math.floor(Math.max(0, Math.min(0.999999, random())) * sides) + 1;

function parseFlatNumber(formula: string): number | null {
  const trimmed = formula.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return null;
}

function parseDiceFormula(formula: string, rollDie: RollDie): number | null {
  const compact = formula.replace(/\s+/g, '');
  const match = compact.match(/^(?:(\d*)d(\d+))(?:([+-])([0-9]+))?$/i);
  if (!match) return null;

  const diceCount = match[1] ? Number(match[1]) : 1;
  const sides = Number(match[2]);
  const sign = match[3];
  const modifier = match[4] ? Number(match[4]) : 0;
  if (!Number.isInteger(diceCount) || diceCount < 1 || !Number.isInteger(sides) || sides < 1) {
    return null;
  }

  let total = 0;
  for (let rollIndex = 0; rollIndex < diceCount; rollIndex += 1) {
    const roll = rollDie(sides);
    if (!Number.isFinite(roll)) return null;
    total += Math.max(1, Math.min(sides, Math.floor(roll)));
  }
  if (sign === '-') return total - modifier;
  return total + modifier;
}

function parseDamageFormula(formula: string, rollDie: RollDie): number | null {
  return parseFlatNumber(formula) ?? parseDiceFormula(formula, rollDie);
}

export function resolveDamage({
  formula,
  damageType = 'Normal',
  target,
  rollDie,
  random = defaultRandom,
}: ResolveDamageInput): ResolveDamageResult {
  const rawDamage = parseDamageFormula(formula, rollDie ?? rollFromRandom(random));
  if (rawDamage === null) {
    return {
      damage: 0,
      damageType,
      rawDamage: 0,
      postDefenseDamage: 0,
      capabilityGaps: [{
        code: 'unsupportedDamageFormula',
        severity: 'warning',
        participantId: target.id,
        participantName: target.name,
        message: `${formula} is not a supported damage formula yet.`,
      }],
    };
  }

  if (target.immunities.includes(damageType)) {
    return {
      damage: 0,
      damageType,
      rawDamage,
      postDefenseDamage: 0,
      capabilityGaps: [],
    };
  }

  const postDefenseDamage = Math.max(0, rawDamage - target.defense);
  let damage = postDefenseDamage;
  if (target.resistances.includes(damageType)) {
    damage = Math.floor(damage / 2);
  }
  if (target.weaknesses.includes(damageType)) {
    damage *= 2;
  }

  return {
    damage,
    damageType,
    rawDamage,
    postDefenseDamage,
    capabilityGaps: [],
  };
}