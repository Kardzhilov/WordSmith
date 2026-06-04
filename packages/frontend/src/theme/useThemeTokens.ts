

import { useContext, useMemo } from 'react';
import { UserPreferencesContext } from '../components/contexts/UserPreferencesContext';
import { lightColors, darkColors, colorSchemes, type ColorTokens } from './tokens';
import { generateLightTokens, generateDarkTokens } from '../utils/colorUtils';


export function useThemeTokens(): ColorTokens {
  const { preferences } = useContext(UserPreferencesContext);
  const themeMode = preferences.theme;
  const schemeName = (preferences.customSettings?.colorScheme as string) ?? 'default';
  const customBase = preferences.customThemeBase ?? 'light';
  const customPrimary = preferences.customPrimary ?? '#2a7a6e';
  const customSecondary = preferences.customSecondary ?? '#8b4c70';

  return useMemo(() => {

    if (themeMode === 'custom') {
      return customBase === 'dark'
        ? generateDarkTokens(customPrimary, customSecondary)
        : generateLightTokens(customPrimary, customSecondary);
    }


    const scheme = colorSchemes[schemeName];
    if (scheme) {
      return themeMode === 'dark' ? scheme.dark : scheme.light;
    }


    return themeMode === 'dark' ? darkColors : lightColors;
  }, [themeMode, schemeName, customBase, customPrimary, customSecondary]);
}
