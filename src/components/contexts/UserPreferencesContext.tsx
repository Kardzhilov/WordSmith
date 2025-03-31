import React, { createContext, useState, ReactNode, useContext, useEffect } from 'react';
import { UserPreferences, defaultUserPreferences } from '../../types/UserPreferences';
import { AuthContext } from './AuthContextProvider';
import { 
    createFileInFolder, 
    fetchFiles, 
    updateFileInFolder, 
    fetchFilesFromFolder, 
    ensureMiscFolderExists, 
    loadUserPreferences,
    ensureMainFolderExists 
} from '../../logic/utils/gapiUtils';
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
}>({
    preferences: defaultUserPreferences,
    setPreferences: () => {},
    preferencesFileId: '',
    setPreferencesFileId: () => {},
    resetPreferences: () => {},
    savePreferences: async () => {},
    applyTheme: () => {},
    applyFontSize: () => {}
});

interface UserPreferencesProviderProps {
    children: ReactNode;
}

export const UserPreferencesProvider: React.FC<UserPreferencesProviderProps> = ({ children }) => {
    const [preferences, setPreferences] = useState<UserPreferences>(defaultUserPreferences);
    const [preferencesFileId, setPreferencesFileId] = useState<string>('');
    const [theme, setTheme] = useState<'light' | 'dark'>(defaultUserPreferences.theme);
    const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>(defaultUserPreferences.fontSize);
    const { isSignedIn } = useContext(AuthContext);
    
    // Add data attributes to the body element for CSS styling
    useEffect(() => {
        document.body.setAttribute('data-theme', theme);
        document.body.setAttribute('data-font-size', fontSize);
    }, [theme, fontSize]);
    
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
    };
    
    const applyTheme = (newTheme: 'light' | 'dark') => {
        setTheme(newTheme);
    };
    
    const applyFontSize = (newFontSize: 'small' | 'medium' | 'large') => {
        setFontSize(newFontSize);
    };
    
    // Update internal state when preferences change
    useEffect(() => {
        setTheme(preferences.theme);
        setFontSize(preferences.fontSize);
    }, [preferences]);
    
    // Load user preferences when signed in
    useEffect(() => {
        if (!isSignedIn) {
            resetPreferences();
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
                const preferencesFile = files.find((file: any) => file.name === 'userPreferences');
                
                if (preferencesFile) {
                    // Use the updated function with token refresh handling
                    const loadedPreferences = await loadUserPreferences(preferencesFile.id);
                    setPreferences(loadedPreferences);
                    setPreferencesFileId(preferencesFile.id);
                }
            } catch (error) {
                console.error("Error loading user preferences:", error);
            }
        };
        
        loadPreferences();
    }, [isSignedIn]);
    
    // Save preferences function
    const savePreferences = async () => {
        if (!isSignedIn) return;
        
        const preferencesData = JSON.stringify({
            ...preferences,
            theme,
            fontSize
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
                    fontSize
                }));
            } catch (error) {
                console.error("Error updating preferences file:", error);
                setPreferencesFileId('');
            }
        } else {
            // Create new preferences file in the misc folder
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
                fontSize
            }));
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
            applyFontSize
        }}>
            <ThemeProvider theme={muiTheme}>
                <CssBaseline />
                {children}
            </ThemeProvider>
        </UserPreferencesContext.Provider>
    );
}; 