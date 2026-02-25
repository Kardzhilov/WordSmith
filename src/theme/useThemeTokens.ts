/**
 * React hook that returns the active color tokens for the current theme.
 *
 * Use this instead of reaching for `useTheme().palette.mode === 'dark'`
 * ternaries scattered across components. The returned tokens object exposes
 * every semantic color, making components theme-aware without hardcoding.
 *
 * @example
 * ```tsx
 * const tokens = useThemeTokens();
 * return <Box sx={{ bgcolor: tokens.bgPaper, color: tokens.textPrimary }}>…</Box>;
 * ```
 */

import { useContext, useMemo } from 'react';
import { UserPreferencesContext } from '../components/contexts/UserPreferencesContext';
import { lightColors, darkColors, colorSchemes, type ColorTokens } from './tokens';

/**
 * Returns the resolved color tokens for the current active theme.
 *
 * Falls back to the built-in light/dark palettes when no custom color
 * scheme is active.
 */
export function useThemeTokens(): ColorTokens {
  const { preferences } = useContext(UserPreferencesContext);
  const mode = preferences.theme;
  const schemeName = (preferences.customSettings?.colorScheme as string) ?? 'default';

  return useMemo(() => {
    const scheme = colorSchemes[schemeName];
    if (scheme) {
      return mode === 'dark' ? scheme.dark : scheme.light;
    }
    return mode === 'dark' ? darkColors : lightColors;
  }, [mode, schemeName]);
}
