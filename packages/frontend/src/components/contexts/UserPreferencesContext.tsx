import React, { createContext, useState, ReactNode, useContext, useEffect, useMemo } from 'react';
import { UserPreferences, defaultUserPreferences, MenuStyleVariant } from '../../types/UserPreferences';
import { NativeAuthContext } from './NativeAuthContext';
import { apiRequest } from '../../services/apiClient';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { buildMuiTheme, lightColors, darkColors, injectThemeTokens } from '../../theme';
import { generateLightTokens, generateDarkTokens } from '../../utils/colorUtils';
import '../../ThemeStyles.css';
import logger from '../../utils/logger';
import { ConnectivityContext } from '../../contexts/ConnectivityContext';
import { getCachedPreferences, setCachedPreferences } from '../../services/offlineDatabase';

// eslint-disable-next-line react-refresh/only-export-components
export const UserPreferencesContext = createContext<{
    preferences: UserPreferences;
    setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>;
    preferencesFileId: string;
    setPreferencesFileId: React.Dispatch<React.SetStateAction<string>>;
    resetPreferences: () => void;
    savePreferences: () => Promise<void>;
    applyTheme: (theme: 'light' | 'dark' | 'custom') => void;
    applyFontSize: (fontSize: 'small' | 'medium' | 'large') => void;
    applyFontFamily: (fontFamily: 'default' | 'dyslexic') => void;
    applyMenuStyle: (style: MenuStyleVariant) => void;
    applyCustomColors: (primary: string, secondary: string, base: 'light' | 'dark') => void;
}>({
    preferences: defaultUserPreferences,
    setPreferences: () => {},
    preferencesFileId: '',
    setPreferencesFileId: () => {},
    resetPreferences: () => {},
    savePreferences: async () => {},
    applyTheme: () => {},
    applyFontSize: () => {},
    applyFontFamily: () => {},
    applyMenuStyle: () => {},
    applyCustomColors: () => {},
});

interface UserPreferencesProviderProps {
    children: ReactNode;
}

export const UserPreferencesProvider: React.FC<UserPreferencesProviderProps> = ({ children }) => {
    const [preferences, setPreferences] = useState<UserPreferences>(defaultUserPreferences);
    const [preferencesFileId, setPreferencesFileId] = useState<string>('');
    const [theme, setTheme] = useState<'light' | 'dark' | 'custom'>(defaultUserPreferences.theme);
    const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>(defaultUserPreferences.fontSize);
    const [fontFamily, setFontFamily] = useState<'default' | 'dyslexic'>(defaultUserPreferences.fontFamily);
    const [menuStyle, setMenuStyle] = useState<MenuStyleVariant>(defaultUserPreferences.menuStyle);
    const [customThemeBase, setCustomThemeBase] = useState<'light' | 'dark'>(defaultUserPreferences.customThemeBase);
    const [customPrimary, setCustomPrimary] = useState<string>(defaultUserPreferences.customPrimary);
    const [customSecondary, setCustomSecondary] = useState<string>(defaultUserPreferences.customSecondary);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isOnline } = useContext(ConnectivityContext);
    const anyAuthed = !!nativeUser;
    
    // Add data attributes to the body element for CSS styling
    useEffect(() => {
        const effectiveMode = theme === 'custom' ? customThemeBase : theme;
        document.body.setAttribute('data-theme', effectiveMode);
        document.body.setAttribute('data-font-size', fontSize);
        document.body.setAttribute('data-font-family', fontFamily);
    }, [theme, customThemeBase, fontSize, fontFamily]);
    
    // Inject CSS custom-property tokens into <head> whenever theme changes
    useEffect(() => {
        if (theme === 'custom') {
            const customLight = generateLightTokens(customPrimary, customSecondary);
            const customDark = generateDarkTokens(customPrimary, customSecondary);
            injectThemeTokens(customLight, customDark);
        } else {
            injectThemeTokens(lightColors, darkColors);
        }
    }, [theme, customPrimary, customSecondary]);
    
    // Build the MUI theme from the shared design tokens
    const activeTokens = useMemo(() => {
        if (theme === 'custom') {
            return customThemeBase === 'dark'
                ? generateDarkTokens(customPrimary, customSecondary)
                : generateLightTokens(customPrimary, customSecondary);
        }
        return theme === 'dark' ? darkColors : lightColors;
    }, [theme, customThemeBase, customPrimary, customSecondary]);

    const effectiveMode: 'light' | 'dark' = theme === 'custom' ? customThemeBase : theme;
    const muiTheme = useMemo(
        () => buildMuiTheme(effectiveMode, activeTokens, fontSize, fontFamily),
        [effectiveMode, activeTokens, fontSize, fontFamily],
    );
    
    const resetPreferences = () => {
        setPreferences(defaultUserPreferences);
        setPreferencesFileId('');
        setTheme(defaultUserPreferences.theme);
        setFontSize(defaultUserPreferences.fontSize);
        setFontFamily(defaultUserPreferences.fontFamily);
        setMenuStyle(defaultUserPreferences.menuStyle);
        setCustomThemeBase(defaultUserPreferences.customThemeBase);
        setCustomPrimary(defaultUserPreferences.customPrimary);
        setCustomSecondary(defaultUserPreferences.customSecondary);
    };
    
    const applyTheme = (newTheme: 'light' | 'dark' | 'custom') => {
        setTheme(newTheme);
    };
    
    const applyFontSize = (newFontSize: 'small' | 'medium' | 'large') => {
        setFontSize(newFontSize);
    };

    const applyFontFamily = (newFontFamily: 'default' | 'dyslexic') => {
        setFontFamily(newFontFamily);
    };
    
    const applyMenuStyle = (style: MenuStyleVariant) => {
        setMenuStyle(style);
    };

    const applyCustomColors = (primary: string, secondary: string, base: 'light' | 'dark') => {
        setCustomPrimary(primary);
        setCustomSecondary(secondary);
        setCustomThemeBase(base);
    };
    
    // Update internal state when preferences change
    useEffect(() => {
        setTheme(preferences.theme);
        setFontSize(preferences.fontSize);
        setFontFamily(preferences.fontFamily ?? 'default');
        setMenuStyle(preferences.menuStyle ?? 1);
        setCustomThemeBase(preferences.customThemeBase ?? 'light');
        setCustomPrimary(preferences.customPrimary ?? '#2a7a6e');
        setCustomSecondary(preferences.customSecondary ?? '#8b4c70');
    }, [preferences]);
    
    // Load user preferences when signed in
    useEffect(() => {
        if (!anyAuthed) {
            resetPreferences();
            return;
        }

        if (!isOnline) {
            getCachedPreferences().then(cached => {
                if (cached) { setPreferences(cached.data); setPreferencesFileId(cached.fileId); }
            }).catch(() => {});
            return;
        }

        apiRequest<Record<string, unknown>>('/preferences')
            .then(prefs => {
                if (!prefs || Object.keys(prefs).length === 0) return;
                const migrated: UserPreferences = { ...defaultUserPreferences, ...prefs as Partial<UserPreferences> };
                delete (migrated as unknown as Record<string, unknown>)['sidebarPosition'];
                setPreferences(migrated);
                setPreferencesFileId('api');
                setCachedPreferences('api', migrated, false).catch(() => {});
            })
            .catch(err => logger.error('[UserPreferences] API load failed:', err));
    }, [anyAuthed, isOnline, nativeUser]);
    
    // Save preferences function
    const savePreferences = async () => {
        if (!anyAuthed) return;

        const currentPrefs: UserPreferences = {
            ...preferences,
            theme,
            fontSize,
            fontFamily,
            menuStyle,
            customThemeBase,
            customPrimary,
            customSecondary,
        };

        await apiRequest('/preferences', { method: 'PUT', body: currentPrefs }).catch(
            err => logger.error('[UserPreferences] API save failed:', err)
        );
        setPreferences(currentPrefs);
        setCachedPreferences('api', currentPrefs, false).catch(() => {});
    };
    
    return (
        <UserPreferencesContext.Provider value={{
            preferences,
            setPreferences,
            preferencesFileId,
            setPreferencesFileId,
            resetPreferences,
            savePreferences,
            applyTheme,
            applyFontSize,
            applyFontFamily,
            applyMenuStyle,
            applyCustomColors,
        }}>
            <ThemeProvider theme={muiTheme}>
                <CssBaseline />
                {children}
            </ThemeProvider>
        </UserPreferencesContext.Provider>
    );
}; 
