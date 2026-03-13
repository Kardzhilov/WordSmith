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
    bgGradient: 'linear-gradient(145deg, #3a3d42 0%, #2c2f34 50%, #1f2226 100%)',
    accent: '#6b7078',
    glow: 'rgba(90, 96, 108, 0.4)',
    badgeBg: '#4a4e56',
    badgeText: '#c0c4cc',
    textAccent: '#8a8e98',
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
    bgGradient: 'linear-gradient(145deg, #3a2a1a 0%, #2e2014 50%, #221810 100%)',
    accent: '#cd7f32',
    glow: 'rgba(205, 127, 50, 0.4)',
    badgeBg: '#7a5520',
    badgeText: '#e8c080',
    textAccent: '#b87333',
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
    bgGradient: 'linear-gradient(145deg, #32343a 0%, #282a30 50%, #1e2026 100%)',
    accent: '#c0c0c0',
    glow: 'rgba(192, 192, 192, 0.45)',
    badgeBg: '#606468',
    badgeText: '#e8eaee',
    textAccent: '#a8aaae',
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
    bgGradient: 'linear-gradient(145deg, #2e2210 0%, #241a0a 50%, #1a1206 100%)',
    accent: '#daa520',
    glow: 'rgba(218, 165, 32, 0.5)',
    badgeBg: '#8a6a18',
    badgeText: '#ffe080',
    textAccent: '#d4a030',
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
    bgGradient: 'linear-gradient(145deg, #282830 0%, #1e1e26 50%, #14141c 100%)',
    accent: '#d0d0e0',
    glow: 'rgba(200, 200, 230, 0.5)',
    badgeBg: '#909498',
    badgeText: '#f4f4f4',
    textAccent: '#c0c0d0',
    hasTilt: true,
    hasShimmer: true,
    hasGlare: true,
    hasHolographic: true,
    hasSparkle: true,
    hasRainbow: false,
    maxTilt: 13,
    glowSpread: 36,
    shimmerSpeed: 1.5,
    intensity: 0.7,
  },

  S: {
    label: 'S Rank',
    flavor: 'World-class quests that endanger countries or the world.',
    bgGradient: 'linear-gradient(145deg, #1e1a28 0%, #181422 50%, #120e1c 100%)',
    accent: '#e0b0ff',
    glow: 'rgba(200, 160, 255, 0.5)',
    badgeBg: 'linear-gradient(135deg, #a060e0, #60c0c0, #e080a0, #80a0e0)',
    badgeText: '#ffffff',
    textAccent: '#c8a8e8',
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
