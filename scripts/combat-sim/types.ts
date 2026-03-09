/**
 * Shared types for the combat simulation CLI tool.
 *
 * These types define the simulation-internal representation of combatants,
 * attacks, abilities, battle results, and statistics. They are intentionally
 * decoupled from the frontend types in src/types/ — converter functions in
 * combatant.ts bridge the two worlds.
 */

// ---------------------------------------------------------------------------
// Combat entities
// ---------------------------------------------------------------------------

/** Side of the battle a combatant belongs to. */
export type Side = 'party' | 'enemies';

/** Where the combatant originated from. */
export type SourceType = 'character' | 'monster';

/** Living status during a battle. */
export type CombatantStatus = 'active' | 'unconscious' | 'stable' | 'dead';

/** A unified attack usable by any combatant. */
export interface SimAttack {
  name: string;
  /** Modifier added to the d100 roll (derived from toHit string). */
  hitModifier: number;
  /** Whether the attack auto-hits (no roll needed). */
  autoHit: boolean;
  /** Dice expression for damage, e.g. "1d8+3". */
  damage: string;
  /** Stamina / exertion cost to perform this attack. */
  cost: number;
  /** Target type: "Single", "Area", "Adjacent", etc. */
  target: string;
  /** Original range string (informational — all assumed melee in v1). */
  range: string;
}

/** A simplified representation of a special combat ability for simulation. */
export interface SimSpecialAbility {
  name: string;
  /** Total stamina cost after channeling stone reduction. */
  totalCost: number;
  /** Base stamina cost before channeling stone. */
  baseCost: number;
  /** Hit modifier = (level - totalCost) * 3 */
  hitModifier: number;
  /** Damage dice expression, if any. */
  damage: string | undefined;
  /** Target scope string. */
  areaOfEffect: string | undefined;
  /** Duration in rounds, 0 = instant. */
  duration: number;
  /** Status effect names this ability can inflict. */
  conditions: string[];
}

/** Active status effect on a combatant. */
export interface ActiveStatusEffect {
  name: string;
  /** Rounds remaining. -1 = indefinite. */
  remainingRounds: number;
}

/**
 * A single combatant in the simulation, unified across characters and monsters.
 * Created fresh (cloned) for each individual battle run.
 */
export interface SimCombatant {
  name: string;
  side: Side;
  sourceType: SourceType;

  // Health
  maxHealth: number;
  currentHealth: number;

  // Defence
  baseDefense: number;
  armorDefense: number;
  shieldDefense: number;
  /** Effective defence = baseDefense (capped by armor) + armorDefense + shieldDefense */
  defense: number;

  // Stamina
  maxStamina: number;
  currentStamina: number;

  // Other stats
  speed: number;
  level: number;
  regenerationRate: number;

  // Equipment flags
  hasShield: boolean;

  // Combat options
  attacks: SimAttack[];
  specialAbilities: SimSpecialAbility[];

  // State during battle
  status: CombatantStatus;
  deathSaveSuccesses: number;
  deathSaveFailures: number;
  consecutiveFailures: number;
  isDefending: boolean;
  caughtBreathLastTurn: boolean;
  statusEffects: ActiveStatusEffect[];

  // Monster-specific
  restCheck: number;
  baseRestCheck: number;
  currentRestCheck: number;
  /** Fixed actions per turn for monsters (ignores stamina table). 0 = use stamina table (characters). */
  monsterActions: number;
  /** Rank-based rest-check increment per turn for monster exhaustion. */
  exhaustionIncrement: number;
  /** Number of turns elapsed (used for exhaustion check — first turn is free). */
  turnsElapsed: number;

  // Channeling stone modifier for special abilities (characters only)
  channelingStoneModifier: number;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export type ActionType =
  | 'attack'
  | 'special_ability'
  | 'defend'
  | 'catch_breath'
  | 'unarmed_attack';

export interface PlannedAction {
  type: ActionType;
  /** Index into combatant.attacks (for 'attack') or specialAbilities (for 'special_ability'). */
  attackIndex?: number;
  /** The chosen target combatant index in the all-combatants array. */
  targetIndex?: number;
  /** Extra target indices for AoE. */
  extraTargetIndices?: number[];
}

// ---------------------------------------------------------------------------
// Battle results
// ---------------------------------------------------------------------------

/** Per-combatant statistics for a single battle. */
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

/** Outcome of a single battle. */
export interface BattleResult {
  winner: Side | 'draw';
  rounds: number;
  combatantResults: CombatantResult[];
}

// ---------------------------------------------------------------------------
// Aggregate statistics
// ---------------------------------------------------------------------------

/** Averaged per-combatant stats across many battles. */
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

/** Full simulation report across N iterations. */
export interface SimulationReport {
  iterations: number;
  partyWinRate: number;
  enemyWinRate: number;
  drawRate: number;
  avgRounds: number;
  combatantStats: AverageCombatantStats[];
  /** One sample battle result for verbose output. */
  sampleBattle?: BattleResult;
}

// ---------------------------------------------------------------------------
// Rank config (matches src/data/generation/rank*.json shape)
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// CLI configuration
// ---------------------------------------------------------------------------

export interface SimConfig {
  characterDir?: string;
  monsterDir?: string;
  generateRank?: string;
  monsterCount: number;
  iterations: number;
  verbose: boolean;
}
