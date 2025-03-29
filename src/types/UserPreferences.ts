export interface UserPreferences {
    id: string;
    theme: 'light' | 'dark';
    fontSize: 'small' | 'medium' | 'large';
    notificationsEnabled: boolean;
    autoSave: boolean;
    customSettings: Record<string, any>;
}

export const defaultUserPreferences: UserPreferences = {
    id: '',
    theme: 'light',
    fontSize: 'medium',
    notificationsEnabled: true,
    autoSave: true,
    customSettings: {}
}; 