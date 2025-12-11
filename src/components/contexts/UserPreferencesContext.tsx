import React, { createContext, useState, ReactNode, useContext, useEffect } from 'react';
import { UserPreferences, defaultUserPreferences } from '../../types/UserPreferences';
import { AuthContext } from './AuthContextProvider';
import { 
    createFileInFolder, 
    updateFileInFolder, 
    fetchFilesFromFolder, 
    ensureMiscFolderExists, 
    loadUserPreferences,
    ensureMainFolderExists,
    deleteFile
} from '../../logic/utils';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
import { appStyles } from '../../App';
import '../../ThemeStyles.css';

export const UserPreferencesContext = createContext<{
    preferences: UserPreferences;
    setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>;
    preferencesFileId: string;
    setPreferencesFileId: React.Dispatch<React.SetStateAction<string>>;
    resetPreferences: () => void;
    savePreferences: () => Promise<void>;
    applyTheme: (theme: 'light' | 'dark') => void;
    applyFontSize: (fontSize: 'small' | 'medium' | 'large') => void;
    applySidebarPosition: (position: 'left' | 'right') => void;
}>({
    preferences: defaultUserPreferences,
    setPreferences: () => {},
    preferencesFileId: '',
    setPreferencesFileId: () => {},
    resetPreferences: () => {},
    savePreferences: async () => {},
    applyTheme: () => {},
    applyFontSize: () => {},
    applySidebarPosition: () => {}
});

interface UserPreferencesProviderProps {
    children: ReactNode;
}

export const UserPreferencesProvider: React.FC<UserPreferencesProviderProps> = ({ children }) => {
    const [preferences, setPreferences] = useState<UserPreferences>(defaultUserPreferences);
    const [preferencesFileId, setPreferencesFileId] = useState<string>('');
    const [theme, setTheme] = useState<'light' | 'dark'>(defaultUserPreferences.theme);
    const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>(defaultUserPreferences.fontSize);
    const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(defaultUserPreferences.sidebarPosition);
    const { isSignedIn, isGapiReady } = useContext(AuthContext);
    
    // Add data attributes to the body element for CSS styling
    useEffect(() => {
        document.body.setAttribute('data-theme', theme);
        document.body.setAttribute('data-font-size', fontSize);
        document.body.setAttribute('data-sidebar-position', sidebarPosition);
    }, [theme, fontSize, sidebarPosition]);
    
    // Create a material-ui theme based on the current preferences
    const muiTheme = createTheme({
        palette: {
            mode: theme,
            primary: {
                main: theme === 'dark' ? '#90caf9' : '#42a5f5',
            },
            secondary: {
                main: theme === 'dark' ? '#f48fb1' : '#f50057',
            },
            background: {
                default: theme === 'dark' ? '#121212' : '#ffffff',
                paper: theme === 'dark' ? '#1e1e1e' : '#ffffff',
            },
        },
        typography: {
            fontSize: fontSize === 'small' ? 12 : fontSize === 'medium' ? 14 : 16,
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        fontSize: fontSize === 'small' ? '0.875rem' : fontSize === 'medium' ? '1rem' : '1.125rem',
                    },
                    '.frame': appStyles.frame,
                },
            },
            MuiButton: {
                styleOverrides: {
                    root: {
                        fontSize: fontSize === 'small' ? '0.8rem' : fontSize === 'medium' ? '0.875rem' : '1rem',
                    },
                },
            },
            MuiMenuItem: {
                styleOverrides: {
                    root: {
                        fontSize: fontSize === 'small' ? '0.875rem' : fontSize === 'medium' ? '1rem' : '1.125rem',
                    },
                },
            },
            MuiAppBar: {
                styleOverrides: {
                    root: appStyles.appBar,
                },
            },
            MuiIconButton: {
                styleOverrides: {
                    root: {
                        transition: 'background-color 0.3s',
                        '&.Mui-selected': {
                            backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.1)',
                            color: theme === 'dark' ? '#fff' : '#000',
                            '&:hover': {
                                backgroundColor: theme === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.2)',
                            },
                        },
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        overflow: 'auto !important',
                    },
                },
            },
        },
    });
    
    const resetPreferences = () => {
        setPreferences(defaultUserPreferences);
        setPreferencesFileId('');
        setTheme(defaultUserPreferences.theme);
        setFontSize(defaultUserPreferences.fontSize);
        setSidebarPosition(defaultUserPreferences.sidebarPosition);
    };
    
    const applyTheme = (newTheme: 'light' | 'dark') => {
        setTheme(newTheme);
    };
    
    const applyFontSize = (newFontSize: 'small' | 'medium' | 'large') => {
        setFontSize(newFontSize);
    };
    
    const applySidebarPosition = (position: 'left' | 'right') => {
        setSidebarPosition(position);
    };
    
    // Update internal state when preferences change
    useEffect(() => {
        setTheme(preferences.theme);
        setFontSize(preferences.fontSize);
        setSidebarPosition(preferences.sidebarPosition);
    }, [preferences]);
    
    // Load user preferences when signed in
    useEffect(() => {
        if (!isSignedIn) {
            resetPreferences();
            return;
        }
        
        // Wait for Google API to be ready
        if (!isGapiReady) {
            console.log('[UserPreferences] Waiting for Google API to be ready...');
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
                const preferencesFiles = files.filter((file: any) => file.name === 'userPreferences');
                
                if (preferencesFiles.length > 0) {
                    // Sort by modifiedTime in descending order to get the most recent file
                    preferencesFiles.sort((a: any, b: any) => {
                        return new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime();
                    });
                    
                    // Use the most recent file
                    const mostRecentFile = preferencesFiles[0];
                    console.log("Loading preferences from most recent file:", mostRecentFile.id);
                    
                    // If there are multiple files, clean up the duplicates
                    if (preferencesFiles.length > 1) {
                        console.log(`Found ${preferencesFiles.length} preference files. Using most recent and cleaning up duplicates.`);
                        
                        // Delete the older preference files (skip the most recent one)
                        for (let i = 1; i < preferencesFiles.length; i++) {
                            try {
                                await deleteFile(preferencesFiles[i].id);
                                console.log(`Deleted duplicate preferences file: ${preferencesFiles[i].id}`);
                            } catch (deleteError) {
                                console.error("Error deleting duplicate preferences file:", deleteError);
                            }
                        }
                    }
                    
                    // Use the updated function with token refresh handling
                    const loadedPreferences = await loadUserPreferences(mostRecentFile.id);
                    setPreferences(loadedPreferences);
                    setPreferencesFileId(mostRecentFile.id);
                }
            } catch (error) {
                console.error("Error loading user preferences:", error);
            }
        };
        
        loadPreferences();
    }, [isSignedIn, isGapiReady]);
    
    // Save preferences function
    const savePreferences = async () => {
        if (!isSignedIn) return;
        
        const preferencesData = JSON.stringify({
            ...preferences,
            theme,
            fontSize,
            sidebarPosition
        });
        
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
                
                // Update preferences state with current theme and fontSize
                setPreferences(prev => ({
                    ...prev,
                    theme,
                    fontSize,
                    sidebarPosition
                }));
            } catch (error) {
                console.error("Error updating preferences file:", error);
                setPreferencesFileId('');
            }
        } else {
            // Check if a userPreferences file already exists in the misc folder
            try {
                const files = await fetchFilesFromFolder(miscFolderId);
                const existingPrefFile = files.find((file: any) => file.name === 'userPreferences');
                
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
                        sidebarPosition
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
                        sidebarPosition
                    }));
                }
            } catch (error) {
                console.error("Error checking or creating preferences file:", error);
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
            applySidebarPosition
        }}>
            <ThemeProvider theme={muiTheme}>
                <CssBaseline />
                {children}
            </ThemeProvider>
        </UserPreferencesContext.Provider>
    );
}; 