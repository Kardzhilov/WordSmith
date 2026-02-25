/**
 * Design tokens for the WordSmith theming system.
 *
 * These tokens define every color, spacing, and typographic value used
 * throughout the app. Both the MUI theme and CSS custom properties are
 * generated from these tokens so that a single change propagates everywhere.
 *
 * To add a new user-selectable color scheme, create a new palette entry
 * following the shape of {@link ColorTokens} and register it in
 * {@link colorSchemes}.
 */

// ---------------------------------------------------------------------------
// Color token shape
// ---------------------------------------------------------------------------

/** A complete set of color values for one theme mode. */
export interface ColorTokens {
  /* ---- Brand / palette ---- */
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  secondaryLight: string;

  /* ---- Backgrounds ---- */
  bgDefault: string;
  bgPaper: string;
  bgElevated: string;
  bgSurface: string;
  bgOverlay: string;
  bgInput: string;

  /* ---- Text ---- */
  textPrimary: string;
  textSecondary: string;
  textDisabled: string;
  textInverse: string;

  /* ---- Borders ---- */
  borderDefault: string;
  borderHover: string;
  borderFocus: string;
  borderStrong: string;

  /* ---- Interactive surfaces ---- */
  surfaceHover: string;
  surfaceSelected: string;
  surfaceActive: string;
  surfaceDisabled: string;

  /* ---- Semantic ---- */
  success: string;
  successBg: string;
  error: string;
  errorBg: string;
  warning: string;
  warningBg: string;
  info: string;
  infoBg: string;

  /* ---- Links ---- */
  link: string;
  linkHover: string;

  /* ---- Component-specific ---- */
  navbarBg: string;
  navbarText: string;
  sidebarBg: string;
  sidebarText: string;
  sidebarBorder: string;
  modalBg: string;
  modalBorder: string;

  /* ---- Game-specific ---- */
  healthBar: string;
  healthBarBg: string;
  staminaBar: string;
  staminaBarBg: string;
  accentGold: string;
  accentGoldBg: string;

  /* ---- Shadows / misc ---- */
  shadowLight: string;
  shadowMedium: string;
  shadowHeavy: string;
  scrollbarTrack: string;
  scrollbarThumb: string;
  scrollbarThumbHover: string;

  /* ---- Placeholder ---- */
  placeholder: string;
}

// ---------------------------------------------------------------------------
// Light palette
// ---------------------------------------------------------------------------

export const lightColors: ColorTokens = {
  /* Muted teal primary — like faded bookbinding dye */
  primary: '#2a7a6e',
  primaryLight: '#4a9e8f',
  primaryDark: '#1b5c53',
  secondary: '#8b4c70',
  secondaryLight: '#b8789e',

  /* Warm parchment backgrounds */
  bgDefault: '#f5f0e8',
  bgPaper: '#faf6ef',
  bgElevated: '#f0ebe2',
  bgSurface: '#f5f0e8',
  bgOverlay: 'rgba(30, 25, 18, 0.6)',
  bgInput: '#faf6ef',

  /* Warm dark text — not pure black */
  textPrimary: '#2c2417',
  textSecondary: '#5c5347',
  textDisabled: 'rgba(44, 36, 23, 0.38)',
  textInverse: '#f5f0e8',

  borderDefault: 'rgba(44, 36, 23, 0.15)',
  borderHover: 'rgba(44, 36, 23, 0.25)',
  borderFocus: 'rgba(42, 122, 110, 0.4)',
  borderStrong: 'rgba(44, 36, 23, 0.3)',

  surfaceHover: 'rgba(42, 122, 110, 0.06)',
  surfaceSelected: 'rgba(42, 122, 110, 0.1)',
  surfaceActive: 'rgba(42, 122, 110, 0.15)',
  surfaceDisabled: 'rgba(44, 36, 23, 0.04)',

  success: '#3d7a48',
  successBg: 'rgba(61, 122, 72, 0.1)',
  error: '#a63629',
  errorBg: 'rgba(166, 54, 41, 0.06)',
  warning: '#b8860b',
  warningBg: 'rgba(184, 134, 11, 0.1)',
  info: '#2a7a6e',
  infoBg: 'rgba(42, 122, 110, 0.08)',

  link: '#1b5c53',
  linkHover: '#2a7a6e',

  /* Navbar: deep teal like a book spine */
  navbarBg: '#1b3a35',
  navbarText: '#e8dfd0',
  sidebarBg: 'rgba(245, 240, 232, 0.92)',
  sidebarText: '#2c2417',
  sidebarBorder: 'rgba(44, 36, 23, 0.12)',
  modalBg: '#faf6ef',
  modalBorder: 'rgba(44, 36, 23, 0.15)',

  healthBar: '#3d7a48',
  healthBarBg: '#e0dbd2',
  staminaBar: '#d4a03c',
  staminaBarBg: '#e0dbd2',
  accentGold: '#b8860b',
  accentGoldBg: 'rgba(184, 134, 11, 0.06)',

  shadowLight: 'rgba(30, 25, 18, 0.1)',
  shadowMedium: 'rgba(30, 25, 18, 0.18)',
  shadowHeavy: 'rgba(30, 25, 18, 0.28)',
  scrollbarTrack: '#ebe5db',
  scrollbarThumb: '#c4b9a8',
  scrollbarThumbHover: '#a89d8c',

  placeholder: '#8a8078',
};

// ---------------------------------------------------------------------------
// Dark palette
// ---------------------------------------------------------------------------

export const darkColors: ColorTokens = {
  /* Bright teal primary for dark mode legibility */
  primary: '#5bbfad',
  primaryLight: '#8ad4c6',
  primaryDark: '#3a9a89',
  secondary: '#c98aac',
  secondaryLight: '#dbb3cb',

  /* Warm dark backgrounds — hint of brown, not pure gray */
  bgDefault: '#171310',
  bgPaper: '#221e19',
  bgElevated: '#2d2823',
  bgSurface: '#1c1814',
  bgOverlay: 'rgba(10, 8, 5, 0.75)',
  bgInput: '#2a2520',

  textPrimary: 'rgba(232, 223, 208, 0.92)',
  textSecondary: 'rgba(232, 223, 208, 0.68)',
  textDisabled: 'rgba(232, 223, 208, 0.35)',
  textInverse: '#171310',

  borderDefault: 'rgba(232, 223, 208, 0.12)',
  borderHover: 'rgba(232, 223, 208, 0.22)',
  borderFocus: 'rgba(91, 191, 173, 0.5)',
  borderStrong: 'rgba(232, 223, 208, 0.3)',

  surfaceHover: 'rgba(91, 191, 173, 0.08)',
  surfaceSelected: 'rgba(91, 191, 173, 0.14)',
  surfaceActive: 'rgba(91, 191, 173, 0.12)',
  surfaceDisabled: 'rgba(232, 223, 208, 0.04)',

  success: '#6abf72',
  successBg: 'rgba(106, 191, 114, 0.12)',
  error: '#d95548',
  errorBg: 'rgba(217, 85, 72, 0.1)',
  warning: '#d4a03c',
  warningBg: 'rgba(212, 160, 60, 0.12)',
  info: '#5bbfad',
  infoBg: 'rgba(91, 191, 173, 0.1)',

  link: '#5bbfad',
  linkHover: '#8ad4c6',

  /* Navbar: deep warm dark */
  navbarBg: '#1c1814',
  navbarText: '#e8dfd0',
  sidebarBg: 'rgba(34, 30, 25, 0.92)',
  sidebarText: 'rgba(232, 223, 208, 0.92)',
  sidebarBorder: 'rgba(232, 223, 208, 0.1)',
  modalBg: '#221e19',
  modalBorder: 'rgba(232, 223, 208, 0.12)',

  healthBar: '#6abf72',
  healthBarBg: '#3a3530',
  staminaBar: '#d4a03c',
  staminaBarBg: '#3a3530',
  accentGold: '#d4a03c',
  accentGoldBg: 'rgba(212, 160, 60, 0.1)',

  shadowLight: 'rgba(0, 0, 0, 0.35)',
  shadowMedium: 'rgba(0, 0, 0, 0.5)',
  shadowHeavy: 'rgba(0, 0, 0, 0.65)',
  scrollbarTrack: '#2a2520',
  scrollbarThumb: '#4a4540',
  scrollbarThumbHover: '#6a6560',

  placeholder: '#7a7268',
};

// ---------------------------------------------------------------------------
// Color scheme registry — extend this to add selectable themes
// ---------------------------------------------------------------------------

export const colorSchemes: Record<string, { light: ColorTokens; dark: ColorTokens }> = {
  default: { light: lightColors, dark: darkColors },
};

// ---------------------------------------------------------------------------
// Spacing & layout tokens (theme-independent)
// ---------------------------------------------------------------------------

export const spacing = {
  /** 4px */
  xs: '4px',
  /** 8px */
  sm: '8px',
  /** 12px */
  md: '12px',
  /** 16px */
  lg: '16px',
  /** 24px */
  xl: '24px',
  /** 32px */
  xxl: '32px',
} as const;

export const borderRadius = {
  sm: '4px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  pill: '9999px',
} as const;

export const navHeight = '64px';

export const transitions = {
  fast: '0.15s ease',
  normal: '0.3s ease',
  slow: '0.5s ease',
} as const;

export const zIndex = {
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070,
  navbar: 1100,
  sidebar: 1200,
} as const;
