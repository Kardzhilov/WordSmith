

export type Side = 'party' | 'enemies';

export type SourceType = 'character' | 'monster';

export type CombatantStatus = 'active' | 'unconscious' | 'stable' | 'dead';

export interface SimAttack {
  name: string;
    hitModifier: number;
    autoHit: boolean;
    damage: string;
    cost: number;
    target: string;
    range: string;
}

export interface SimSpecialAbility {
  name: string;
    totalCost: number;
    baseCost: number;
    hitModifier: number;
    damage: string | undefined;
    areaOfEffect: string | undefined;
    duration: number;
    conditions: string[];
}

export interface ActiveStatusEffect {
  name: string;
    remainingRounds: number;
}

export interface SimCombatant {
  name: string;
  side: Side;
  sourceType: SourceType;

  maxHealth: number;
  currentHealth: number;

  baseDefense: number;
  armorDefense: number;
  shieldDefense: number;
    defense: number;

  maxStamina: number;
  currentStamina: number;

  speed: number;
  level: number;
  regenerationRate: number;

  hasShield: boolean;

  attacks: SimAttack[];
  specialAbilities: SimSpecialAbility[];

  status: CombatantStatus;
  deathSaveSuccesses: number;
  deathSaveFailures: number;
  consecutiveFailures: number;
  isDefending: boolean;
  caughtBreathLastTurn: boolean;
  statusEffects: ActiveStatusEffect[];

  restCheck: number;
  baseRestCheck: number;
  currentRestCheck: number;
    monsterActions: number;
    exhaustionIncrement: number;
    turnsElapsed: number;

  channelingStoneModifier: number;
}


export type ActionType =
  | 'attack'
  | 'special_ability'
  | 'defend'
  | 'catch_breath'
  | 'unarmed_attack';

export interface PlannedAction {
  type: ActionType;
    attackIndex?: number;
    targetIndex?: number;
    extraTargetIndices?: number[];
}


export interface CombatantResult {
  name: string;
  side: Side;
  sourceType: SourceType;
  damageDealt: number;
  damageTaken: number;
  hitsLanded: number;
  hitsMissed: number;
  abilitiesUsed: number;
  timesUnconscious: number;
  finalStatus: CombatantStatus;
  healthRemaining: number;
  staminaRemaining: number;
}

export interface BattleResult {
  winner: Side | 'draw';
  rounds: number;
  combatantResults: CombatantResult[];
}


export interface AverageCombatantStats {
  name: string;
  side: Side;
  sourceType: SourceType;
  avgDamageDealt: number;
  avgDamageTaken: number;
  avgHitsLanded: number;
  avgHitsMissed: number;
  avgAbilitiesUsed: number;
  avgTimesUnconscious: number;
  survivalRate: number;
  avgHealthRemaining: number;
}

export interface SimulationReport {
  iterations: number;
  partyWinRate: number;
  enemyWinRate: number;
  drawRate: number;
  avgRounds: number;
  combatantStats: AverageCombatantStats[];
    sampleBattle?: BattleResult;
}


export interface RankRange {
  min: number;
  max: number;
}

export interface AttackTemplate {
  name: string;
  toHit: string;
  damage: string;
  range: string;
  target: string;
  exertion: number;
}

export interface RankConfig {
  health: RankRange;
  defense: RankRange;
  actions: RankRange;
  speed: RankRange;
  restCheck: RankRange;
  sizes: string[];
  movementTypes: string[][];
  types: string[][];
  attitudes: string[];
  attacks: {
    count: RankRange;
    templates: AttackTemplate[];
  };
  abilities: {
    count: RankRange;
    table: string;
  };
  immunities: {
    count: RankRange;
    options: string[];
  };
  namePatterns: string[];
  creatureTypes: string[];
  descriptionTemplates: string[];
}


export interface SimConfig {
  characterDir?: string;
  monsterDir?: string;
  generateRank?: string;
  monsterCount: number;
  iterations: number;
  verbose: boolean;
}
