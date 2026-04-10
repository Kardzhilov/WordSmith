// Centralized threat level calculation
// This is the single source of truth for all threat level calculations

import threatConfigJson from '../../data/threatConfig.json';

export interface ThreatCalculationConfig {
  // Base stats weights
  healthWeight: number;
  defenseWeight: number;
  actionsWeight: number;
  speedWeight: number;
  speedMultiplier: number; // Applied after speedWeight
  
  // Combat weights
  attacksWeight: number;
  attackExertionMultiplier: number; // Multiplied by exertion before applying attacksWeight
  specialAbilitiesWeight: number;
  specialAbilitiesMultiplier: number; // Applied to count before weight
  
  // Other factors
  immunitiesWeight: number; // Per immunity
  weaknessesWeight: number; // Per weakness (negative = reduces threat)
  resistancesWeight: number; // Per resistance
  
  // Size modifiers
  sizeModifiers: Record<string, number>;
  
  // Rank modifiers
  rankModifiers: Record<string, number>;
}

// Load configuration from shared JSON file
// Edit src/data/threatConfig.json to change the calculation weights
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
  // Calculate base threat from core stats
  let baseThreat = 
    (monster.health * config.healthWeight) +
    (monster.defense * config.defenseWeight) +
    (monster.actions * config.actionsWeight) +
    (monster.speed * config.speedWeight * config.speedMultiplier);
  
  // Add threat from attacks
  const attackThreat = monster.attacks.reduce((total, attack) => {
    return total + (attack.exertion * config.attackExertionMultiplier);
  }, 0);
  baseThreat += attackThreat * config.attacksWeight;
  
  // Add immunities threat
  const immunitiesThreat = monster.immunities.length * config.immunitiesWeight;
  baseThreat += immunitiesThreat;
  
  // Add weaknesses (reduces threat — having weaknesses makes monster less threatening)
  const weaknessesThreat = (monster.weaknesses?.length || 0) * config.weaknessesWeight;
  baseThreat += weaknessesThreat;
  
  // Add resistances (increases threat)
  const resistancesThreat = (monster.resistances?.length || 0) * config.resistancesWeight;
  baseThreat += resistancesThreat;
  
  // Add threat from special abilities
  const specialAbilitiesThreat = (monster.specialAbilities?.length || 0) * config.specialAbilitiesMultiplier;
  baseThreat += specialAbilitiesThreat * config.specialAbilitiesWeight;
  
  // Apply size modifier
  const sizeModifier = config.sizeModifiers[monster.size] || 1.0;
  baseThreat *= sizeModifier;
  
  // Apply rank modifier
  const rankModifier = config.rankModifiers[monster.rank] || 1.0;
  baseThreat *= rankModifier;
  
  // Round to nearest integer, minimum 1
  return Math.max(1, Math.round(baseThreat));
}
