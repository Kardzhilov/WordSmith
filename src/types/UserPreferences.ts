export interface UserPreferences {
    id: string;
    theme: 'light' | 'dark';
    fontSize: 'small' | 'medium' | 'large';
    sidebarPosition: 'left' | 'right';
    notificationsEnabled: boolean;
    autoSave: boolean;
    customSettings: Record<string, any>;
}

export const defaultUserPreferences: UserPreferences = {
    id: '',
    theme: 'light',
    fontSize: 'medium',
    sidebarPosition: 'right',
    notificationsEnabled: true,
    autoSave: true,
    customSettings: {}
}; 