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
import { generateLightTokens, generateDarkTokens } from '../utils/colorUtils';

/**
 * Returns the resolved color tokens for the current active theme.
 *
 * Supports built-in light/dark palettes, registered color schemes, and
 * fully custom user-chosen palettes generated at runtime.
 */
export function useThemeTokens(): ColorTokens {
  const { preferences } = useContext(UserPreferencesContext);
  const themeMode = preferences.theme;
  const schemeName = (preferences.customSettings?.colorScheme as string) ?? 'default';
  const customBase = preferences.customThemeBase ?? 'light';
  const customPrimary = preferences.customPrimary ?? '#2a7a6e';
  const customSecondary = preferences.customSecondary ?? '#8b4c70';

  return useMemo(() => {
    /* Custom user-defined palette */
    if (themeMode === 'custom') {
      return customBase === 'dark'
        ? generateDarkTokens(customPrimary, customSecondary)
        : generateLightTokens(customPrimary, customSecondary);
    }

    /* Named color scheme from the registry */
    const scheme = colorSchemes[schemeName];
    if (scheme) {
      return themeMode === 'dark' ? scheme.dark : scheme.light;
    }

    /* Default built-in palettes */
    return themeMode === 'dark' ? darkColors : lightColors;
  }, [themeMode, schemeName, customBase, customPrimary, customSecondary]);
}
