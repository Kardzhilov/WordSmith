/**
 * Maps stone colors to their corresponding emoji representation
 * @param color The color name to map to an emoji
 * @returns The corresponding emoji for None or empty string for other colors
 */
export const getStoneColorEmoji = (color: string): string => {
  if (color === 'None') {
    return '❌';
  } else {
    return ''; // Return empty string for other colors, as we'll use colored circles
  }
};

/**
 * Gets the CSS color value for a stone color name
 * @param color The stone color name
 * @returns The corresponding CSS color value
 */
export const getStoneColorValue = (color: string): string => {
  const colorMap: {[key: string]: string} = {
    'White': '#ffffff',
    'Pink': '#ff69b4',
    'Red': '#ff0000',
    'Orange': '#ffa500',
    'Yellow': '#ffff00',
    'Green': '#00ff00',
    'Blue': '#0000ff',
    'Violet': '#8a2be2',
    'Black': '#000000'
  };
  return colorMap[color] || '#cccccc';
};

// ---------------------------------------------------------------------------
// HSL helpers for theme generation
// ---------------------------------------------------------------------------

interface HSL {
  h: number; // 0–360
  s: number; // 0–100
  l: number; // 0–100
}

/** Convert a hex color string (e.g. `#2a7a6e`) to HSL. */
export function hexToHsl(hex: string): HSL {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { h: 0, s: 0, l: 50 };

  const r = parseInt(result[1], 16) / 255;
  const g = parseInt(result[2], 16) / 255;
  const b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

/** Convert HSL values to a hex color string. */
export function hslToHex(h: number, s: number, l: number): string {
  const sN = Math.max(0, Math.min(100, s)) / 100;
  const lN = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * lN - 1)) * sN;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lN - c / 2;

  let rr = 0, gg = 0, bb = 0;
  if (h < 60) { rr = c; gg = x; }
  else if (h < 120) { rr = x; gg = c; }
  else if (h < 180) { gg = c; bb = x; }
  else if (h < 240) { gg = x; bb = c; }
  else if (h < 300) { rr = x; bb = c; }
  else { rr = c; bb = x; }

  const toHex = (n: number) => {
    const hex = Math.round((n + m) * 255).toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
  };

  return `#${toHex(rr)}${toHex(gg)}${toHex(bb)}`;
}

/** Create an `rgba(r, g, b, a)` string from a hex color and alpha. */
export function hexToRgba(hex: string, alpha: number): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return `rgba(0, 0, 0, ${alpha})`;
  return `rgba(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}, ${alpha})`;
}

/** Lighten a hex color by shifting lightness up. */
function lighten(hex: string, amount: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + amount));
}

/** Darken a hex color by shifting lightness down. */
function darken(hex: string, amount: number): string {
  const hsl = hexToHsl(hex);
  return hslToHex(hsl.h, hsl.s, Math.max(0, hsl.l - amount));
}

/** Clamp a number between min and max. */
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// ---------------------------------------------------------------------------
// Full token generation from user-chosen primary/secondary colors
// ---------------------------------------------------------------------------

import type { ColorTokens } from '../theme/tokens';

/**
 * Generate a complete light-mode {@link ColorTokens} set from user-chosen
 * primary and secondary colors.
 *
 * Backgrounds are tinted with the primary hue at very low saturation.
 * Semantic colors (success, error, etc.) remain fixed for UX consistency.
 *
 * @param primary  - Hex color for the primary brand color.
 * @param secondary - Hex color for the secondary/accent color.
 */
export function generateLightTokens(primary: string, secondary: string): ColorTokens {
  const p = hexToHsl(primary);

  const bgHue = p.h;
  const bgSat = clamp(p.s, 5, 15);
  const textDark = hslToHex(bgHue, clamp(p.s, 8, 20), 12);

  return {
    primary,
    primaryLight: lighten(primary, 15),
    primaryDark: darken(primary, 12),
    secondary,
    secondaryLight: lighten(secondary, 15),

    bgDefault: hslToHex(bgHue, bgSat, 95),
    bgPaper: hslToHex(bgHue, bgSat - 3, 97),
    bgElevated: hslToHex(bgHue, bgSat, 93),
    bgSurface: hslToHex(bgHue, bgSat, 95),
    bgOverlay: hexToRgba(textDark, 0.6),
    bgInput: hslToHex(bgHue, bgSat - 3, 97),

    textPrimary: textDark,
    textSecondary: hslToHex(bgHue, clamp(p.s, 6, 14), 35),
    textDisabled: hexToRgba(textDark, 0.38),
    textInverse: hslToHex(bgHue, bgSat, 95),

    borderDefault: hexToRgba(textDark, 0.15),
    borderHover: hexToRgba(textDark, 0.25),
    borderFocus: hexToRgba(primary, 0.4),
    borderStrong: hexToRgba(textDark, 0.3),

    surfaceHover: hexToRgba(primary, 0.06),
    surfaceSelected: hexToRgba(primary, 0.1),
    surfaceActive: hexToRgba(primary, 0.15),
    surfaceDisabled: hexToRgba(textDark, 0.04),

    success: '#3d7a48',
    successBg: 'rgba(61, 122, 72, 0.1)',
    error: '#a63629',
    errorBg: 'rgba(166, 54, 41, 0.06)',
    warning: '#b8860b',
    warningBg: 'rgba(184, 134, 11, 0.1)',
    info: primary,
    infoBg: hexToRgba(primary, 0.08),

    link: darken(primary, 10),
    linkHover: primary,

    navbarBg: darken(primary, 30),
    navbarText: hslToHex(bgHue, bgSat, 92),
    sidebarBg: hexToRgba(hslToHex(bgHue, bgSat, 95), 0.92),
    sidebarText: textDark,
    sidebarBorder: hexToRgba(textDark, 0.12),
    modalBg: hslToHex(bgHue, bgSat - 3, 97),
    modalBorder: hexToRgba(textDark, 0.15),

    healthBar: '#3d7a48',
    healthBarBg: hslToHex(bgHue, 6, 87),
    staminaBar: '#d4a03c',
    staminaBarBg: hslToHex(bgHue, 6, 87),
    accentGold: '#b8860b',
    accentGoldBg: 'rgba(184, 134, 11, 0.06)',

    shadowLight: hexToRgba(textDark, 0.1),
    shadowMedium: hexToRgba(textDark, 0.18),
    shadowHeavy: hexToRgba(textDark, 0.28),
    scrollbarTrack: hslToHex(bgHue, bgSat, 91),
    scrollbarThumb: hslToHex(bgHue, bgSat, 76),
    scrollbarThumbHover: hslToHex(bgHue, bgSat, 66),

    placeholder: hslToHex(bgHue, clamp(p.s, 4, 10), 52),
  };
}

/**
 * Generate a complete dark-mode {@link ColorTokens} set from user-chosen
 * primary and secondary colors.
 *
 * The primary color is automatically lightened when needed so it remains
 * legible on dark backgrounds.
 *
 * @param primary  - Hex color for the primary brand color.
 * @param secondary - Hex color for the secondary/accent color.
 */
export function generateDarkTokens(primary: string, secondary: string): ColorTokens {
  const p = hexToHsl(primary);

  /* Lighten the primary for dark-mode legibility when the user picks a
     naturally dark color. */
  const displayPrimary = lighten(primary, p.l < 50 ? 20 : 5);
  const displaySecondary = lighten(secondary, hexToHsl(secondary).l < 50 ? 20 : 5);

  const bgHue = p.h;
  const bgSat = clamp(p.s, 4, 12);
  const textLight = hslToHex(bgHue, clamp(p.s, 6, 14), 90);

  return {
    primary: displayPrimary,
    primaryLight: lighten(displayPrimary, 12),
    primaryDark: darken(displayPrimary, 10),
    secondary: displaySecondary,
    secondaryLight: lighten(displaySecondary, 12),

    bgDefault: hslToHex(bgHue, bgSat, 7),
    bgPaper: hslToHex(bgHue, bgSat, 11),
    bgElevated: hslToHex(bgHue, bgSat, 15),
    bgSurface: hslToHex(bgHue, bgSat, 8),
    bgOverlay: hexToRgba(hslToHex(bgHue, bgSat, 3), 0.75),
    bgInput: hslToHex(bgHue, bgSat, 13),

    textPrimary: hexToRgba(textLight, 0.92),
    textSecondary: hexToRgba(textLight, 0.68),
    textDisabled: hexToRgba(textLight, 0.35),
    textInverse: hslToHex(bgHue, bgSat, 7),

    borderDefault: hexToRgba(textLight, 0.12),
    borderHover: hexToRgba(textLight, 0.22),
    borderFocus: hexToRgba(displayPrimary, 0.5),
    borderStrong: hexToRgba(textLight, 0.3),

    surfaceHover: hexToRgba(displayPrimary, 0.08),
    surfaceSelected: hexToRgba(displayPrimary, 0.14),
    surfaceActive: hexToRgba(displayPrimary, 0.12),
    surfaceDisabled: hexToRgba(textLight, 0.04),

    success: '#6abf72',
    successBg: 'rgba(106, 191, 114, 0.12)',
    error: '#d95548',
    errorBg: 'rgba(217, 85, 72, 0.1)',
    warning: '#d4a03c',
    warningBg: 'rgba(212, 160, 60, 0.12)',
    info: displayPrimary,
    infoBg: hexToRgba(displayPrimary, 0.1),

    link: displayPrimary,
    linkHover: lighten(displayPrimary, 10),

    navbarBg: hslToHex(bgHue, bgSat, 8),
    navbarText: textLight,
    sidebarBg: hexToRgba(hslToHex(bgHue, bgSat, 11), 0.92),
    sidebarText: hexToRgba(textLight, 0.92),
    sidebarBorder: hexToRgba(textLight, 0.1),
    modalBg: hslToHex(bgHue, bgSat, 11),
    modalBorder: hexToRgba(textLight, 0.12),

    healthBar: '#6abf72',
    healthBarBg: hslToHex(bgHue, bgSat, 20),
    staminaBar: '#d4a03c',
    staminaBarBg: hslToHex(bgHue, bgSat, 20),
    accentGold: '#d4a03c',
    accentGoldBg: 'rgba(212, 160, 60, 0.1)',

    shadowLight: 'rgba(0, 0, 0, 0.35)',
    shadowMedium: 'rgba(0, 0, 0, 0.5)',
    shadowHeavy: 'rgba(0, 0, 0, 0.65)',
    scrollbarTrack: hslToHex(bgHue, bgSat, 13),
    scrollbarThumb: hslToHex(bgHue, bgSat, 25),
    scrollbarThumbHover: hslToHex(bgHue, bgSat, 35),

    placeholder: hslToHex(bgHue, clamp(p.s, 4, 10), 45),
  };
}