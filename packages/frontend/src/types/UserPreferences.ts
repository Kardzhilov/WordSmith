
export type MenuStyleVariant = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;


export type RulesTextAlign = 'left' | 'center' | 'right';


export type RulesFont = 'default' | 'serif' | 'sans-serif' | 'monospace' | 'alegreya' | 'cinzel';

export interface UserPreferences {
    id: string;
    theme: 'light' | 'dark' | 'custom';
    fontSize: 'small' | 'medium' | 'large';
    fontFamily: 'default' | 'dyslexic';

    menuStyle: MenuStyleVariant;
    notificationsEnabled: boolean;
    autoSave: boolean;

    customThemeBase: 'light' | 'dark';

    customPrimary: string;

    customSecondary: string;

    showPortrait: boolean;

    rulesTextAlign: RulesTextAlign;

    rulesFont: RulesFont;
    customSettings: Record<string, unknown>;
}

export const defaultUserPreferences: UserPreferences = {
    id: '',
    theme: 'light',
    fontSize: 'medium',
    fontFamily: 'default',
    menuStyle: 1,
    notificationsEnabled: true,
    autoSave: true,
    customThemeBase: 'light',
    customPrimary: '#2a7a6e',
    customSecondary: '#8b4c70',
    showPortrait: false,
    rulesTextAlign: 'left',
    rulesFont: 'default',
    customSettings: {},
};