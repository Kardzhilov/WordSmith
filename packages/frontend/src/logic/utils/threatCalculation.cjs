// CommonJS version of threat calculation for Node.js scripts
// This imports from the shared configuration file

const threatConfigJson = require('../../data/threatConfig.json');

// Load configuration from shared JSON file
// Edit src/data/threatConfig.json to change the calculation weights
const DEFAULT_THREAT_CONFIG = threatConfigJson;

function calculateThreatLevel(monster, config = DEFAULT_THREAT_CONFIG) {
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

  // Weaknesses reduce, resistances increase — keep parity with threatCalculation.ts
  const weaknessesThreat = (monster.weaknesses?.length || 0) * config.weaknessesWeight;
  baseThreat += weaknessesThreat;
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

module.exports = {
  calculateThreatLevel,
  DEFAULT_THREAT_CONFIG
};
