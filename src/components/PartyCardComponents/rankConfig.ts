/**
 * Visual configuration for each adventuring rank tier (F → S).
 *
 * Each rank maps to a color palette, effect flags, and intensity values
 * that the PartyCard component uses to progressively increase visual
 * impressiveness.
 */

export type Rank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export interface RankVisualConfig {
  /** Display label for the rank tier */
  label: string;
  /** Short flavor description from the Guild rank system */
  flavor: string;

  /* ── Color palette ── */
  /** Primary card background gradient colors */
  bgGradient: string;
  /** Border / accent color */
  accent: string;
  /** Glow / shadow color (with alpha) */
  glow: string;
  /** Rank badge background */
  badgeBg: string;
  /** Rank badge text color */
  badgeText: string;
  /** Secondary text accent */
  textAccent: string;

  /* ── Effect flags ── */
  hasTilt: boolean;
  hasShimmer: boolean;
  hasGlare: boolean;
  hasHolographic: boolean;
  hasSparkle: boolean;
  hasRainbow: boolean;

  /* ── Intensity values ── */
  /** Max tilt angle in degrees */
  maxTilt: number;
  /** Glow spread radius in px */
  glowSpread: number;
  /** Shimmer animation duration in seconds */
  shimmerSpeed: number;
  /** Overall effect intensity 0–1 */
  intensity: number;
}

export const RANK_ORDER: Rank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

export const RANK_CONFIGS: Record<Rank, RankVisualConfig> = {
  F: {
    label: 'F Rank',
    flavor: 'Easy tasks that pose little danger.',
    bgGradient: 'linear-gradient(145deg, #3a3a3e 0%, #2a2a2e 50%, #1e1e22 100%)',
    accent: '#6a6a72',
    glow: 'rgba(100, 100, 110, 0.35)',
    badgeBg: '#484850',
    badgeText: '#b8b8c0',
    textAccent: '#8a8a94',
    hasTilt: true,
    hasShimmer: false,
    hasGlare: false,
    hasHolographic: false,
    hasSparkle: false,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 8,
    shimmerSpeed: 0,
    intensity: 0.15,
  },

  E: {
    label: 'E Rank',
    flavor: 'Slightly more difficult tasks with some danger.',
    bgGradient: 'linear-gradient(145deg, #2e3328 0%, #232920 50%, #1a1f16 100%)',
    accent: '#5a7a4a',
    glow: 'rgba(90, 122, 74, 0.35)',
    badgeBg: '#3a4e30',
    badgeText: '#a8c896',
    textAccent: '#7ea068',
    hasTilt: true,
    hasShimmer: false,
    hasGlare: false,
    hasHolographic: false,
    hasSparkle: false,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 8,
    shimmerSpeed: 0,
    intensity: 0.7,
  },

  D: {
    label: 'D Rank',
    flavor: 'Moderate difficulty tasks with moderate danger.',
    bgGradient: 'linear-gradient(145deg, #352a1e 0%, #2a2015 50%, #201810 100%)',
    accent: '#b8860b',
    glow: 'rgba(184, 134, 11, 0.4)',
    badgeBg: '#6b4c1e',
    badgeText: '#f0d080',
    textAccent: '#c8a050',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: false,
    hasHolographic: false,
    hasSparkle: false,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 12,
    shimmerSpeed: 3,
    intensity: 0.7,
  },

  C: {
    label: 'C Rank',
    flavor: 'Difficult tasks that pose a high amount of danger.',
    bgGradient: 'linear-gradient(145deg, #2a2d33 0%, #1e2128 50%, #16191e 100%)',
    accent: '#a0a8b8',
    glow: 'rgba(160, 168, 184, 0.45)',
    badgeBg: '#4a5060',
    badgeText: '#d0d8e8',
    textAccent: '#8890a0',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: true,
    hasHolographic: false,
    hasSparkle: false,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 18,
    shimmerSpeed: 2.5,
    intensity: 0.7,
  },

  B: {
    label: 'B Rank',
    flavor: 'Very difficult tasks requiring great planning.',
    bgGradient: 'linear-gradient(145deg, #2d2518 0%, #221a10 50%, #1a130a 100%)',
    accent: '#d4a03c',
    glow: 'rgba(212, 160, 60, 0.5)',
    badgeBg: '#7a5a1e',
    badgeText: '#ffe090',
    textAccent: '#d4a03c',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: true,
    hasHolographic: true,
    hasSparkle: false,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 24,
    shimmerSpeed: 2,
    intensity: 0.7,
  },

  A: {
    label: 'A Rank',
    flavor: 'Extremely difficult tasks with great danger.',
    bgGradient: 'linear-gradient(145deg, #1e2230 0%, #161a28 50%, #101420 100%)',
    accent: '#88c0e0',
    glow: 'rgba(136, 192, 224, 0.5)',
    badgeBg: '#2a4060',
    badgeText: '#c0e0ff',
    textAccent: '#88c0e0',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: true,
    hasHolographic: true,
    hasSparkle: true,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 32,
    shimmerSpeed: 1.5,
    intensity: 0.7,
  },

  S: {
    label: 'S Rank',
    flavor: 'World-class quests that endanger countries or the world.',
    bgGradient: 'linear-gradient(145deg, #1a1028 0%, #140c22 50%, #0e081a 100%)',
    accent: '#c080ff',
    glow: 'rgba(192, 128, 255, 0.55)',
    badgeBg: 'linear-gradient(135deg, #6a2fd0, #d02fa0, #2fa0d0)',
    badgeText: '#ffffff',
    textAccent: '#d0a0ff',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: true,
    hasHolographic: true,
    hasSparkle: true,
    hasRainbow: true,
    maxTilt: 13,
    glowSpread: 40,
    shimmerSpeed: 1,
    intensity: 0.7,
  },
};
