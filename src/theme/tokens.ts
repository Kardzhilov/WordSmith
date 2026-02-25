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
  primary: '#42a5f5',
  primaryLight: '#90caf9',
  primaryDark: '#1976d2',
  secondary: '#f50057',
  secondaryLight: '#f48fb1',

  bgDefault: '#ffffff',
  bgPaper: '#ffffff',
  bgElevated: '#f8f9fa',
  bgSurface: '#ffffff',
  bgOverlay: 'rgba(0, 0, 0, 0.6)',
  bgInput: '#ffffff',

  textPrimary: 'rgba(0, 0, 0, 0.87)',
  textSecondary: 'rgba(0, 0, 0, 0.6)',
  textDisabled: 'rgba(0, 0, 0, 0.38)',
  textInverse: '#ffffff',

  borderDefault: 'rgba(0, 0, 0, 0.12)',
  borderHover: 'rgba(0, 0, 0, 0.2)',
  borderFocus: 'rgba(33, 150, 243, 0.3)',
  borderStrong: 'rgba(0, 0, 0, 0.3)',

  surfaceHover: 'rgba(0, 0, 0, 0.04)',
  surfaceSelected: 'rgba(0, 0, 0, 0.08)',
  surfaceActive: 'rgba(0, 0, 0, 0.12)',
  surfaceDisabled: 'rgba(0, 0, 0, 0.04)',

  success: '#4caf50',
  successBg: 'rgba(76, 175, 80, 0.1)',
  error: '#d32f2f',
  errorBg: 'rgba(255, 0, 0, 0.05)',
  warning: '#f9a825',
  warningBg: 'rgba(249, 168, 37, 0.1)',
  info: '#1976d2',
  infoBg: 'rgba(25, 118, 210, 0.08)',

  link: '#1976d2',
  linkHover: '#1565c0',

  navbarBg: '#42a5f5',
  navbarText: '#ffffff',
  sidebarBg: 'rgba(255, 255, 255, 0.8)',
  sidebarText: 'rgba(0, 0, 0, 0.87)',
  sidebarBorder: 'rgba(0, 0, 0, 0.1)',
  modalBg: '#ffffff',
  modalBorder: 'rgba(0, 0, 0, 0.12)',

  healthBar: '#4caf50',
  healthBarBg: '#e0e0e0',
  staminaBar: '#ffc107',
  staminaBarBg: '#e0e0e0',
  accentGold: '#f9a825',
  accentGoldBg: 'rgba(255, 215, 0, 0.05)',

  shadowLight: 'rgba(0, 0, 0, 0.1)',
  shadowMedium: 'rgba(0, 0, 0, 0.15)',
  shadowHeavy: 'rgba(0, 0, 0, 0.25)',
  scrollbarTrack: '#f1f1f1',
  scrollbarThumb: '#c1c1c1',
  scrollbarThumbHover: '#a8a8a8',

  placeholder: '#999999',
};

// ---------------------------------------------------------------------------
// Dark palette
// ---------------------------------------------------------------------------

export const darkColors: ColorTokens = {
  primary: '#90caf9',
  primaryLight: '#bbdefb',
  primaryDark: '#42a5f5',
  secondary: '#f48fb1',
  secondaryLight: '#f8bbd0',

  bgDefault: '#121212',
  bgPaper: '#1e1e1e',
  bgElevated: '#2a2a2a',
  bgSurface: '#1a1a1a',
  bgOverlay: 'rgba(0, 0, 0, 0.7)',
  bgInput: '#2c2c2c',

  textPrimary: 'rgba(255, 255, 255, 0.87)',
  textSecondary: 'rgba(255, 255, 255, 0.7)',
  textDisabled: 'rgba(255, 255, 255, 0.38)',
  textInverse: '#000000',

  borderDefault: 'rgba(255, 255, 255, 0.12)',
  borderHover: 'rgba(255, 255, 255, 0.2)',
  borderFocus: 'rgba(144, 202, 249, 0.5)',
  borderStrong: 'rgba(255, 255, 255, 0.3)',

  surfaceHover: 'rgba(255, 255, 255, 0.08)',
  surfaceSelected: 'rgba(255, 255, 255, 0.16)',
  surfaceActive: 'rgba(255, 255, 255, 0.12)',
  surfaceDisabled: 'rgba(255, 255, 255, 0.04)',

  success: '#66bb6a',
  successBg: 'rgba(76, 175, 80, 0.15)',
  error: '#f44336',
  errorBg: 'rgba(255, 0, 0, 0.1)',
  warning: '#ffa726',
  warningBg: 'rgba(255, 167, 38, 0.15)',
  info: '#42a5f5',
  infoBg: 'rgba(66, 165, 245, 0.12)',

  link: '#90caf9',
  linkHover: '#bbdefb',

  navbarBg: '#1e1e1e',
  navbarText: '#ffffff',
  sidebarBg: 'rgba(30, 30, 30, 0.8)',
  sidebarText: 'rgba(255, 255, 255, 0.87)',
  sidebarBorder: 'rgba(255, 255, 255, 0.1)',
  modalBg: '#1a1a1a',
  modalBorder: 'rgba(255, 255, 255, 0.12)',

  healthBar: '#66bb6a',
  healthBarBg: '#333333',
  staminaBar: '#ffa726',
  staminaBarBg: '#333333',
  accentGold: '#ffa726',
  accentGoldBg: 'rgba(255, 215, 0, 0.1)',

  shadowLight: 'rgba(0, 0, 0, 0.3)',
  shadowMedium: 'rgba(0, 0, 0, 0.4)',
  shadowHeavy: 'rgba(0, 0, 0, 0.6)',
  scrollbarTrack: '#2c2c2c',
  scrollbarThumb: '#555555',
  scrollbarThumbHover: '#777777',

  placeholder: '#888888',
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
