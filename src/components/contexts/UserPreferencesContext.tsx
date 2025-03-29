import React, { createContext, useState, ReactNode, useContext, useEffect } from 'react';
import { UserPreferences, defaultUserPreferences } from '../../types/UserPreferences';
import { AuthContext } from './AuthContextProvider';
import { createFileInFolder, fetchFiles, updateFileInFolder } from '../../logic/utils/gapiUtils';

export const UserPreferencesContext = createContext<{
    preferences: UserPreferences;
    setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>;
    preferencesFileId: string;
    setPreferencesFileId: React.Dispatch<React.SetStateAction<string>>;
    resetPreferences: () => void;
    savePreferences: () => Promise<void>;
}>({
    preferences: defaultUserPreferences,
    setPreferences: () => {},
    preferencesFileId: '',
    setPreferencesFileId: () => {},
    resetPreferences: () => {},
    savePreferences: async () => {}
});

interface UserPreferencesProviderProps {
    children: ReactNode;
}

export const UserPreferencesProvider: React.FC<UserPreferencesProviderProps> = ({ children }) => {
    const [preferences, setPreferences] = useState<UserPreferences>(defaultUserPreferences);
    const [preferencesFileId, setPreferencesFileId] = useState<string>('');
    const { isSignedIn } = useContext(AuthContext);
    
    const resetPreferences = () => {
        setPreferences(defaultUserPreferences);
        setPreferencesFileId('');
    };
    
    // Load user preferences when signed in
    useEffect(() => {
        if (!isSignedIn) {
            resetPreferences();
            return;
        }
        
        const loadPreferences = async () => {
            try {
                const files = await fetchFiles();
                const preferencesFile = files.find((file: any) => file.name === 'userPreferences');
                
                if (preferencesFile) {
                    const fileContentResponse = await window.gapi.client.request({
                        path: `/drive/v3/files/${preferencesFile.id}`,
                        params: {
                            alt: "media",
                        },
                    });
                    
                    const loadedPreferences = JSON.parse(fileContentResponse.body);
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
        
        const preferencesData = JSON.stringify(preferences);
        
        if (preferencesFileId) {
            try {
                // Update existing preferences file
                await updateFileInFolder(preferencesData, 'userPreferences', preferencesFileId);
            } catch (error) {
                console.error("Error updating preferences file:", error);
                setPreferencesFileId('');
            }
        } else {
            // Create new preferences file
            const newFileId = await createFileInFolder(preferencesData, 'userPreferences');
            setPreferencesFileId(newFileId);
            setPreferences(prev => ({
                ...prev,
                id: newFileId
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
            savePreferences
        }}>
            {children}
        </UserPreferencesContext.Provider>
    );
}; 