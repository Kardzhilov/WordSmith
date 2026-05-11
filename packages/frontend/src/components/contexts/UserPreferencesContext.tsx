import React, { createContext, useState, ReactNode, useContext, useEffect, useMemo } from 'react';
import { UserPreferences, defaultUserPreferences, MenuStyleVariant } from '../../types/UserPreferences';
import { AuthContext } from './AuthContextProvider';
import { NativeAuthContext } from './NativeAuthContext';
import { apiRequest } from '../../services/apiClient';
import { 
    createFileInFolder, 
    updateFileInFolder, 
    fetchFilesFromFolder, 
    ensureMiscFolderExists, 
    loadUserPreferences,
    ensureMainFolderExists,
    deleteFile
} from '../../logic/utils';
import type { DriveFile } from '../../logic/utils/types';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { buildMuiTheme, lightColors, darkColors, injectThemeTokens } from '../../theme';
import { generateLightTokens, generateDarkTokens } from '../../utils/colorUtils';
import '../../ThemeStyles.css';
import logger from '../../utils/logger';
import { ConnectivityContext } from '../../contexts/ConnectivityContext';
import { getCachedPreferences, setCachedPreferences, addToSyncQueue } from '../../services/offlineDatabase';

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
    const { isSignedIn, isGapiReady } = useContext(AuthContext);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isOnline } = useContext(ConnectivityContext);
    const anyAuthed = isSignedIn || nativeUser !== null;
    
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

        // === NATIVE API PATH ===
        if (nativeUser && !isSignedIn) {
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
            return;
        }

        // === DRIVE PATH ===
        // When offline, load preferences from IndexedDB cache
        if (!isOnline) {
            logger.debug('[UserPreferences] Offline — loading from IndexedDB cache');
            getCachedPreferences().then(cached => {
                if (cached) {
                    setPreferences(cached.data);
                    setPreferencesFileId(cached.fileId);
                }
            }).catch(err => logger.error('[UserPreferences] IDB load failed:', err));
            return;
        }
        
        // Wait for Google API to be ready
        if (!isGapiReady) {
            logger.debug('[UserPreferences] Waiting for Google API to be ready...');
            return;
        }
        
        const loadPreferences = async () => {
            try {
                // First, ensure the main WordSmith folder exists
                const mainFolderId = await ensureMainFolderExists();
                
                // Then ensure the misc folder exists within it
                const miscFolderId = await ensureMiscFolderExists(mainFolderId);
                
                // Then fetch files from the misc folder
                const files = await fetchFilesFromFolder(miscFolderId);
                
                // Find all userPreferences files (might be multiple due to duplication)
                const preferencesFiles = files.filter((file: DriveFile) => file.name === 'userPreferences');
                
                if (preferencesFiles.length > 0) {
                    // Sort by modifiedTime in descending order to get the most recent file
                    preferencesFiles.sort((a: DriveFile, b: DriveFile) => {
                        return new Date(b.modifiedTime ?? 0).getTime() - new Date(a.modifiedTime ?? 0).getTime();
                    });
                    
                    // Use the most recent file
                    const mostRecentFile = preferencesFiles[0];
                    logger.debug("Loading preferences from most recent file:", mostRecentFile.id);
                    
                    // If there are multiple files, clean up the duplicates
                    if (preferencesFiles.length > 1) {
                        logger.debug(`Found ${preferencesFiles.length} preference files. Using most recent and cleaning up duplicates.`);
                        
                        // Delete the older preference files (skip the most recent one)
                        for (let i = 1; i < preferencesFiles.length; i++) {
                            try {
                                await deleteFile(preferencesFiles[i].id);
                                logger.debug(`Deleted duplicate preferences file: ${preferencesFiles[i].id}`);
                            } catch (deleteError) {
                                logger.error("Error deleting duplicate preferences file:", deleteError);
                            }
                        }
                    }
                    
                    // Use the updated function with token refresh handling
                    const loaded = await loadUserPreferences(mostRecentFile.id);
                    // Migrate legacy preferences: map old sidebarPosition to menuStyle
                    const migrated: UserPreferences = {
                        ...defaultUserPreferences,
                        ...loaded,
                        menuStyle: (loaded as UserPreferences).menuStyle
                            ?? defaultUserPreferences.menuStyle,
                    };
                    // Strip the removed sidebarPosition field if present
                    delete (migrated as unknown as Record<string, unknown>)['sidebarPosition'];
                    setPreferences(migrated);
                    setPreferencesFileId(mostRecentFile.id);
                    
                    // Cache to IndexedDB for offline access
                    setCachedPreferences(mostRecentFile.id, migrated, false).catch(
                        err => logger.error('[UserPreferences] IDB cache failed:', err)
                    );
                }
            } catch (error) {
                logger.error("Error loading user preferences:", error);
            }
        };
        
        loadPreferences();
    }, [anyAuthed, isSignedIn, isGapiReady, isOnline, nativeUser]);
    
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

        // === NATIVE API PATH ===
        if (nativeUser && !isSignedIn) {
            await apiRequest('/preferences', { method: 'PUT', body: currentPrefs }).catch(
                err => logger.error('[UserPreferences] API save failed:', err)
            );
            setPreferences(currentPrefs);
            setCachedPreferences('api', currentPrefs, false).catch(() => {});
            return;
        }

        // === DRIVE PATH ===
        const preferencesData = JSON.stringify(currentPrefs);
        
        // When offline, save to IndexedDB + sync queue
        if (!isOnline) {
            logger.debug('[UserPreferences] Offline — saving to IndexedDB');
            const existingEntry = await getCachedPreferences();
            await setCachedPreferences(preferencesFileId || 'current', currentPrefs, true);
            if (preferencesFileId) {
                await addToSyncQueue({
                    type: 'update',
                    store: 'preferences',
                    fileId: preferencesFileId,
                    data: currentPrefs,
                    timestamp: new Date().toISOString(),
                    baseTimestamp: existingEntry?.lastModified ?? new Date().toISOString(),
                });
            }
            setPreferences(currentPrefs);
            return;
        }
        
        // First ensure the main WordSmith folder exists
        const mainFolderId = await ensureMainFolderExists();
        
        // Then ensure the misc folder exists within it
        const miscFolderId = await ensureMiscFolderExists(mainFolderId);
        
        if (preferencesFileId) {
            try {
                // Update existing preferences file
                await updateFileInFolder(
                    preferencesFileId,
                    'userPreferences',
                    preferencesData,
                    miscFolderId
                );
                
                // Update preferences state with current values
                setPreferences(prev => ({
                    ...prev,
                    theme,
                    fontSize,
                    fontFamily,
                    menuStyle,
                    customThemeBase,
                    customPrimary,
                    customSecondary,
                }));
                
                // Cache to IndexedDB
                setCachedPreferences(preferencesFileId, currentPrefs, false).catch(
                    err => logger.error('[UserPreferences] IDB cache after save failed:', err)
                );
            } catch (error) {
                logger.error("Error updating preferences file:", error);
                setPreferencesFileId('');
            }
        } else {
            // Check if a userPreferences file already exists in the misc folder
            try {
                const files = await fetchFilesFromFolder(miscFolderId);
                const existingPrefFile = files.find((file: DriveFile) => file.name === 'userPreferences');
                
                if (existingPrefFile) {
                    // Use the existing file instead of creating a new one
                    await updateFileInFolder(
                        existingPrefFile.id,
                        'userPreferences',
                        preferencesData,
                        miscFolderId
                    );
                    setPreferencesFileId(existingPrefFile.id);
                    setPreferences(prev => ({
                        ...prev,
                        id: existingPrefFile.id,
                        theme,
                        fontSize,
                        fontFamily,
                        menuStyle,
                        customThemeBase,
                        customPrimary,
                        customSecondary,
                    }));
                } else {
                    // Create new preferences file only if none exists
                    const newFileId = await createFileInFolder(
                        miscFolderId,
                        'userPreferences',
                        preferencesData
                    );
                    setPreferencesFileId(newFileId);
                    setPreferences(prev => ({
                        ...prev,
                        id: newFileId,
                        theme,
                        fontSize,
                        fontFamily,
                        menuStyle,
                        customThemeBase,
                        customPrimary,
                        customSecondary,
                    }));
                }
            } catch (error) {
                logger.error("Error checking or creating preferences file:", error);
            }
        }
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