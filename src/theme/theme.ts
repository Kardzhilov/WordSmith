/**
 * MUI theme factory.
 *
 * Creates a Material UI theme whose palette and component overrides are
 * derived from the design tokens in {@link ./tokens}. This ensures the MUI
 * theme and the CSS custom properties stay perfectly in sync.
 */

import { createTheme, type Theme } from '@mui/material';
import type { ColorTokens } from './tokens';
import { navHeight } from './tokens';

/** Font size in `rem` per user preference. */
const fontSizeMap = {
  small: { base: 14, body: '1rem', button: '0.9rem', menu: '1rem' },
  medium: { base: 16, body: '1.125rem', button: '1rem', menu: '1.125rem' },
  large: { base: 18, body: '1.25rem', button: '1.125rem', menu: '1.25rem' },
} as const;

/** Font family stacks per user preference. */
const fontFamilyMap = {
  default: {
    body: "'Alegreya', Georgia, 'Times New Roman', serif",
    heading: "'Cinzel', 'Palatino Linotype', serif",
    button: "'Alegreya', Georgia, serif",
  },
  dyslexic: {
    body: "'Lexend', 'Verdana', 'Arial', sans-serif",
    heading: "'Lexend', 'Verdana', 'Arial', sans-serif",
    button: "'Lexend', 'Verdana', sans-serif",
  },
} as const;

/**
 * Build a complete MUI theme from the active color tokens, font size, and
 * font family preferences.
 */
export function buildMuiTheme(
  mode: 'light' | 'dark',
  tokens: ColorTokens,
  fontSize: 'small' | 'medium' | 'large',
  fontFamily: 'default' | 'dyslexic' = 'default',
): Theme {
  const fs = fontSizeMap[fontSize];
  const ff = fontFamilyMap[fontFamily];

  return createTheme({
    palette: {
      mode,
      primary: { main: tokens.primary, light: tokens.primaryLight, dark: tokens.primaryDark },
      secondary: { main: tokens.secondary, light: tokens.secondaryLight },
      background: { default: tokens.bgDefault, paper: tokens.bgPaper },
      text: { primary: tokens.textPrimary, secondary: tokens.textSecondary, disabled: tokens.textDisabled },
      success: { main: tokens.success },
      error: { main: tokens.error },
      warning: { main: tokens.warning },
      info: { main: tokens.info },
      divider: tokens.borderDefault,
      action: {
        hover: tokens.surfaceHover,
        selected: tokens.surfaceSelected,
        active: tokens.surfaceActive,
        disabled: tokens.surfaceDisabled,
        disabledBackground: tokens.surfaceDisabled,
      },
    },
    typography: {
      fontSize: fs.base,
      fontFamily: ff.body,
      h1: { fontFamily: ff.heading, fontWeight: 600, letterSpacing: '0.03em' },
      h2: { fontFamily: ff.heading, fontWeight: 600, letterSpacing: '0.02em' },
      h3: { fontFamily: ff.heading, fontWeight: 500, letterSpacing: '0.02em' },
      h4: { fontFamily: ff.heading, fontWeight: 500, letterSpacing: '0.01em' },
      h5: { fontFamily: ff.heading, fontWeight: 500 },
      h6: { fontFamily: ff.heading, fontWeight: 500 },
      button: { fontFamily: ff.button, fontWeight: 600, letterSpacing: '0.03em' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { fontSize: fs.body },
          '.frame': {
            height: '100%',
            width: '100vw',
            marginTop: navHeight,
            overflow: 'hidden',
          },
        },
      },
      MuiButton: {
        styleOverrides: { root: { fontSize: fs.button } },
      },
      MuiMenuItem: {
        styleOverrides: { root: { fontSize: fs.menu } },
      },
      MuiAppBar: {
        styleOverrides: { root: { minHeight: navHeight } },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            transition: 'background-color 0.3s',
            '&.Mui-selected': {
              backgroundColor: tokens.surfaceSelected,
              color: tokens.textPrimary,
              '&:hover': { backgroundColor: tokens.surfaceActive },
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { overflow: 'auto !important' } },
      },
    },
  });
}
