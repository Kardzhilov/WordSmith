import styles from './GemIcon.module.css';

interface GemIconProps {
  /** Visual tier: 1 = simple, 2 = medium facets, 3 = brilliant cut */
  tier: 1 | 2 | 3;
  /** CSS color for the gem */
  color: string;
  /** Size in px (default: 32) */
  size?: number;
}

/** Unique ID counter to avoid SVG gradient/filter ID collisions */
let idCounter = 0;
function gemId() {
  return `gem-${++idCounter}`;
}

/** Simple 4-facet gem shape — tiers None, White, Pink, Red */
const Tier1Gem = ({ color, size }: { color: string; size: number }) => {
  const id = gemId();
  return (
    <svg viewBox="0 0 80 100" width={size} height={size * 1.25} className={styles.gem} aria-hidden="true">
      <defs>
        <linearGradient id={`t1f-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity={0.9} />
          <stop offset="100%" stopColor={color} stopOpacity={0.5} />
        </linearGradient>
      </defs>
      <polygon points="40,4 76,36 40,96 4,36" fill={`url(#t1f-${id})`} stroke={color} strokeWidth={2} strokeOpacity={0.6} />
      <polygon points="40,14 62,36 40,72 18,36" fill="rgba(255,255,255,0.12)" />
      <polygon points="40,4 52,24 40,18 28,24" fill="rgba(255,255,255,0.2)" />
    </svg>
  );
};

/** Medium 8-facet gem — tiers Orange, Yellow, Green */
const Tier2Gem = ({ color, size }: { color: string; size: number }) => {
  const id = gemId();
  return (
    <svg viewBox="0 0 80 100" width={size} height={size * 1.25} className={`${styles.gem} ${styles.tier2}`} aria-hidden="true">
      <defs>
        <linearGradient id={`t2f-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity={0.95} />
          <stop offset="50%" stopColor={color} stopOpacity={0.7} />
          <stop offset="100%" stopColor={color} stopOpacity={0.5} />
        </linearGradient>
        <filter id={`t2g-${id}`}>
          <feDropShadow dx="0" dy="0" stdDeviation="1" floodColor={color} floodOpacity="0.3" />
        </filter>
      </defs>
      <polygon points="40,2 68,16 78,46 68,80 40,98 12,80 2,46 12,16" fill={`url(#t2f-${id})`} stroke={color} strokeWidth={1.5} strokeOpacity={0.5} filter={`url(#t2g-${id})`} />
      <polygon points="40,2 68,16 56,36 40,28 24,36 12,16" fill="rgba(255,255,255,0.1)" />
      <polygon points="12,16 2,46 20,52 24,36" fill="rgba(255,255,255,0.06)" />
      <polygon points="68,16 78,46 60,52 56,36" fill="rgba(255,255,255,0.06)" />
      <polygon points="24,36 56,36 60,52 56,68 40,76 24,68 20,52" fill="rgba(255,255,255,0.08)" />
      <polygon points="12,80 24,68 40,76 20,52 2,46" fill="rgba(0,0,0,0.1)" />
      <polygon points="68,80 56,68 40,76 60,52 78,46" fill="rgba(0,0,0,0.1)" />
      <polygon points="40,98 12,80 24,68 40,76 56,68 68,80" fill="rgba(0,0,0,0.15)" />
      <polygon points="40,2 46,14 40,10 34,14" fill="rgba(255,255,255,0.3)" />
    </svg>
  );
};

/** Brilliant 12+ facet gem — tiers Blue, Violet, Black */
const Tier3Gem = ({ color, size }: { color: string; size: number }) => {
  const id = gemId();
  return (
    <svg viewBox="0 0 80 100" width={size} height={size * 1.25} className={`${styles.gem} ${styles.tier3}`} aria-hidden="true">
      <defs>
        <linearGradient id={`t3f-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} stopOpacity={1} />
          <stop offset="40%" stopColor={color} stopOpacity={0.8} />
          <stop offset="100%" stopColor={color} stopOpacity={0.55} />
        </linearGradient>
        <radialGradient id={`t3s-${id}`} cx="35%" cy="30%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
        <filter id={`t3g-${id}`}>
          <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor={color} floodOpacity="0.4" />
          <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor={color} floodOpacity="0.2" />
        </filter>
      </defs>
      <polygon points="40,1 56,8 70,20 78,38 76,58 66,76 52,90 40,96 28,90 14,76 4,58 2,38 10,20 24,8" fill={`url(#t3f-${id})`} stroke={color} strokeWidth={1} strokeOpacity={0.4} filter={`url(#t3g-${id})`} />
      <polygon points="40,1 56,8 48,22 40,16 32,22 24,8" fill="rgba(255,255,255,0.12)" />
      <polygon points="56,8 70,20 58,30 48,22" fill="rgba(255,255,255,0.08)" />
      <polygon points="24,8 10,20 22,30 32,22" fill="rgba(255,255,255,0.08)" />
      <polygon points="70,20 78,38 62,42 58,30" fill="rgba(255,255,255,0.05)" />
      <polygon points="10,20 2,38 18,42 22,30" fill="rgba(255,255,255,0.05)" />
      <polygon points="32,22 48,22 58,30 62,42 58,56 48,66 40,70 32,66 22,56 18,42 22,30" fill="rgba(255,255,255,0.06)" />
      <polygon points="78,38 76,58 62,54 62,42" fill="rgba(0,0,0,0.08)" />
      <polygon points="2,38 4,58 18,54 18,42" fill="rgba(0,0,0,0.08)" />
      <polygon points="76,58 66,76 54,66 62,54" fill="rgba(0,0,0,0.12)" />
      <polygon points="4,58 14,76 26,66 18,54" fill="rgba(0,0,0,0.12)" />
      <polygon points="66,76 52,90 48,72 54,66" fill="rgba(0,0,0,0.15)" />
      <polygon points="14,76 28,90 32,72 26,66" fill="rgba(0,0,0,0.15)" />
      <polygon points="40,96 52,90 48,72 40,70 32,72 28,90" fill="rgba(0,0,0,0.18)" />
      <polygon points="40,1 56,8 70,20 78,38 76,58 66,76 52,90 40,96 28,90 14,76 4,58 2,38 10,20 24,8" fill={`url(#t3s-${id})`} />
      <line x1="40" y1="6" x2="40" y2="16" stroke="white" strokeWidth="1" strokeOpacity="0.4" />
      <line x1="34" y1="11" x2="46" y2="11" stroke="white" strokeWidth="1" strokeOpacity="0.4" />
    </svg>
  );
};

/**
 * Gem icon with visual complexity that scales by tier.
 *
 * Tier 1 (None–Red): Simple 4-facet kite shape
 * Tier 2 (Orange–Green): 8-facet octagonal cut with glow
 * Tier 3 (Blue–Black): 12+ facet brilliant cut with double glow and animation
 */
const GemIcon = ({ tier, color, size }: GemIconProps) => {
  const s = size ?? 32;

  if (tier === 3) return <Tier3Gem color={color} size={s} />;
  if (tier === 2) return <Tier2Gem color={color} size={s} />;
  return <Tier1Gem color={color} size={s} />;
};

export default GemIcon;
