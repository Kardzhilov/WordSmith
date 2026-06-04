
export interface DiceRollResult {

  expression: string;

  label: string;

  sides: number;

  rolls: number[];

  modifier: number;

  extraDice: number;

  flatBonus: number;

  total: number;

  isPercentile: boolean;
}


export interface DiceRollRequest {

  expression: string;

  label: string;

  prefilledModifier?: number;

  prefilledExtraDice?: number;
}
