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
  small: { base: 12, body: '0.875rem', button: '0.8rem', menu: '0.875rem' },
  medium: { base: 14, body: '1rem', button: '0.875rem', menu: '1rem' },
  large: { base: 16, body: '1.125rem', button: '1rem', menu: '1.125rem' },
} as const;

/**
 * Build a complete MUI theme from the active color tokens and font size pref.
 */
export function buildMuiTheme(
  mode: 'light' | 'dark',
  tokens: ColorTokens,
  fontSize: 'small' | 'medium' | 'large',
): Theme {
  const fs = fontSizeMap[fontSize];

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
    typography: { fontSize: fs.base },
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
