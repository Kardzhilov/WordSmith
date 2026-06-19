type RandomSource = () => number;

export interface ResolveHitInput {
  /** Flat bonus added to the d100 roll. */
  toHitModifier: number;
  /** Some attacks (e.g. monster `toHit: 'auto'`) bypass the roll entirely. */
  autoHit?: boolean;
  /** The target's defence — the value the modified roll must exceed to land. */
  targetDefense: number;
  /** Deterministic 1-100 roller (override in tests). */
  rollD100?: () => number;
  random?: RandomSource;
}

export interface ResolveHitResult {
  hit: boolean;
  roll: number;
  total: number;
}

const d100From = (random: RandomSource): (() => number) => () => (
  Math.floor(Math.max(0, Math.min(0.999999, random())) * 100) + 1
);

/**
 * Resolves a WordSmith to-hit: roll d100, add the attack's modifier, and land the hit when the
 * total is **strictly greater** than the target's defence (see docs/combat — "96 is higher than
 * their 40 defence, so it hits"). Defence is an accuracy threshold, never damage reduction.
 */
export function resolveHit({
  toHitModifier,
  autoHit = false,
  targetDefense,
  rollD100,
  random = Math.random,
}: ResolveHitInput): ResolveHitResult {
  if (autoHit) {
    return { hit: true, roll: 100, total: Number.POSITIVE_INFINITY };
  }
  const roll = (rollD100 ?? d100From(random))();
  const total = roll + toHitModifier;
  return { hit: total > targetDefense, roll, total };
}
