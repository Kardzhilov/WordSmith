const threatConfigJson = require('../../data/threatConfig.json');

const DEFAULT_THREAT_CONFIG = threatConfigJson;

function calculateThreatLevel(monster, config = DEFAULT_THREAT_CONFIG) {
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

module.exports = {
  calculateThreatLevel,
  DEFAULT_THREAT_CONFIG
};
