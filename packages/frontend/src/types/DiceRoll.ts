/** Result of a dice roll with full breakdown. */
export interface DiceRollResult {
  /** Original dice expression (e.g. "2d6+3") */
  expression: string;
  /** Label describing what was rolled (e.g. "Damage: Longsword") */
  label: string;
  /** Number of sides on each die */
  sides: number;
  /** Individual die results */
  rolls: number[];
  /** Base modifier from the expression */
  modifier: number;
  /** Extra dice added/removed by user */
  extraDice: number;
  /** Flat bonus/penalty added by user */
  flatBonus: number;
  /** Final computed total (minimum 0) */
  total: number;
  /** Whether this was a d100-type roll (for critical detection) */
  isPercentile: boolean;
}

/** Request to open the dice roll dialog. */
export interface DiceRollRequest {
  /** Dice expression to roll (e.g. "2d6+3", "1d100", "1d10") */
  expression: string;
  /** Descriptive label (e.g. "To Hit: Longsword") */
  label: string;
  /** Pre-filled flat modifier (e.g. weapon hit bonus) */
  prefilledModifier?: number;
  /** Pre-filled extra dice adjustment */
  prefilledExtraDice?: number;
}
