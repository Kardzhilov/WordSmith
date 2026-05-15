/** Valid menu style variant IDs (1–9). Each maps to a themed ScrollNav trigger. */
export type MenuStyleVariant = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** Text alignment option for rules pages. */
export type RulesTextAlign = 'left' | 'center' | 'right';

/** Font family option for rules pages. */
export type RulesFont = 'default' | 'serif' | 'sans-serif' | 'monospace' | 'alegreya' | 'cinzel';

export interface UserPreferences {
    id: string;
    theme: 'light' | 'dark' | 'custom';
    fontSize: 'small' | 'medium' | 'large';
    fontFamily: 'default' | 'dyslexic';
    /** ScrollNav visual variant (1–9). Replaces the old sidebar position setting. */
    menuStyle: MenuStyleVariant;
    notificationsEnabled: boolean;
    autoSave: boolean;
    /** Base mode for the custom theme (light or dark backgrounds). */
    customThemeBase: 'light' | 'dark';
    /** User-chosen primary color hex (e.g. `#2a7a6e`). */
    customPrimary: string;
    /** User-chosen secondary color hex (e.g. `#8b4c70`). */
    customSecondary: string;
    /** Whether to display the character portrait on the character sheet. */
    showPortrait: boolean;
    /** Text alignment for rules pages. */
    rulesTextAlign: RulesTextAlign;
    /** Font family used on rules pages. */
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