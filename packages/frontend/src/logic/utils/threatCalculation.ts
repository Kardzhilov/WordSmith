
import threatConfigJson from '../../data/threatConfig.json';

export interface ThreatCalculationConfig {
  healthWeight: number;
  defenseWeight: number;
  actionsWeight: number;
  speedWeight: number;
  speedMultiplier: number; // Applied after speedWeight

  attacksWeight: number;
  attackExertionMultiplier: number; // Multiplied by exertion before applying attacksWeight
  specialAbilitiesWeight: number;
  specialAbilitiesMultiplier: number; // Applied to count before weight

  immunitiesWeight: number; // Per immunity
  weaknessesWeight: number; // Per weakness (negative = reduces threat)
  resistancesWeight: number; // Per resistance

  sizeModifiers: Record<string, number>;

  rankModifiers: Record<string, number>;
}

export const DEFAULT_THREAT_CONFIG: ThreatCalculationConfig = threatConfigJson;

export interface MonsterForThreatCalculation {
  health: number;
  defense: number;
  actions: number;
  speed: number;
  attacks: Array<{ exertion: number }>;
  specialAbilities?: string[];
  immunities: string[];
  weaknesses?: string[];
  resistances?: string[];
  size: string;
  rank: string;
}

export function calculateThreatLevel(
  monster: MonsterForThreatCalculation,
  config: ThreatCalculationConfig = DEFAULT_THREAT_CONFIG
): number {
  let baseThreat =
    (monster.health * config.healthWeight) +
    (monster.defense * config.defenseWeight) +
    (monster.actions * config.actionsWeight) +
    (monster.speed * config.speedWeight * config.speedMultiplier);

  const attackThreat = monster.attacks.reduce((total, attack) => {
    return total + (attack.exertion * config.attackExertionMultiplier);
  }, 0);
  baseThreat += attackThreat * config.attacksWeight;

  const immunitiesThreat = monster.immunities.length * config.immunitiesWeight;
  baseThreat += immunitiesThreat;

  const weaknessesThreat = (monster.weaknesses?.length || 0) * config.weaknessesWeight;
  baseThreat += weaknessesThreat;

  const resistancesThreat = (monster.resistances?.length || 0) * config.resistancesWeight;
  baseThreat += resistancesThreat;

  const specialAbilitiesThreat = (monster.specialAbilities?.length || 0) * config.specialAbilitiesMultiplier;
  baseThreat += specialAbilitiesThreat * config.specialAbilitiesWeight;

  const sizeModifier = config.sizeModifiers[monster.size] || 1.0;
  baseThreat *= sizeModifier;

  const rankModifier = config.rankModifiers[monster.rank] || 1.0;
  baseThreat *= rankModifier;

  return Math.max(1, Math.round(baseThreat));
}
