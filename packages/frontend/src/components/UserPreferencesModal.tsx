import React, { useContext, useEffect, useState, useCallback } from 'react';
import { 
  Box, 
  Button, 
  FormControl, 
  FormControlLabel, 
  FormLabel, 
  MenuItem,
  Modal, 
  Radio, 
  RadioGroup, 
  Select,
  Switch,
  Typography,
  Divider,
  Alert,
} from '@mui/material';
import CloudSyncIcon from '@mui/icons-material/CloudSync';
import type { SelectChangeEvent } from '@mui/material';
import { UserPreferencesContext } from './contexts/UserPreferencesContext';
import { VARIANT_CONFIG } from './CharacterComponents/ScrollNav';
import ScrollNavTriggerPreview from './CharacterComponents/ScrollNavTriggerPreview';
import type { MenuStyleVariant, RulesTextAlign, RulesFont } from '../types/UserPreferences';
import { AuthContext } from './contexts/AuthContextProvider';
import MigrationModal from './MigrationModal';
import './UserPreferencesModal.css';

interface UserPreferencesModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const UserPreferencesModal: React.FC<UserPreferencesModalProps> = ({ open, setOpen }) => {
  const { isSignedIn } = useContext(AuthContext);
  const [migrationOpen, setMigrationOpen] = useState(false);
  const { 
    preferences, 
    setPreferences, 
    savePreferences,
    applyTheme,
    applyFontSize,
    applyFontFamily,
    applyMenuStyle,
    applyCustomColors,
  } = useContext(UserPreferencesContext);
  
  const [localPreferences, setLocalPreferences] = useState({ ...preferences });
  const [hasInitialized, setHasInitialized] = useState(false);

  // Initialize local preferences when the modal opens
  useEffect(() => {
    if (open && !hasInitialized) {
      setLocalPreferences({ ...preferences });
      setHasInitialized(true);
    } else if (!open) {
      setHasInitialized(false);
    }
  }, [open, preferences, hasInitialized]);

  const handleClose = () => {
    // Revert to original preferences when closing without saving
    applyTheme(preferences.theme);
    applyFontSize(preferences.fontSize);
    applyFontFamily(preferences.fontFamily ?? 'default');
    applyMenuStyle(preferences.menuStyle ?? 1);
    applyCustomColors(
      preferences.customPrimary ?? '#2a7a6e',
      preferences.customSecondary ?? '#8b4c70',
      preferences.customThemeBase ?? 'light',
    );
    setOpen(false);
  };

  const handleSave = async () => {
    // Apply all settings
    applyTheme(localPreferences.theme);
    applyFontSize(localPreferences.fontSize);
    applyFontFamily(localPreferences.fontFamily ?? 'default');
    applyMenuStyle(localPreferences.menuStyle ?? 1);
    applyCustomColors(
      localPreferences.customPrimary ?? '#2a7a6e',
      localPreferences.customSecondary ?? '#8b4c70',
      localPreferences.customThemeBase ?? 'light',
    );
    
    // Then set the preferences and save
    setPreferences(localPreferences);
    await savePreferences();
    setOpen(false);
  };

  const handleThemeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTheme = event.target.value as 'light' | 'dark' | 'custom';
    
    // Apply theme in real-time for preview
    applyTheme(newTheme);
    if (newTheme === 'custom') {
      applyCustomColors(
        localPreferences.customPrimary ?? '#2a7a6e',
        localPreferences.customSecondary ?? '#8b4c70',
        localPreferences.customThemeBase ?? 'light',
      );
    }
    
    setLocalPreferences({
      ...localPreferences,
      theme: newTheme,
    });
  };

  const handleFontSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFontSize = event.target.value as 'small' | 'medium' | 'large';
    applyFontSize(newFontSize);
    setLocalPreferences({ ...localPreferences, fontSize: newFontSize });
  };

  const handleFontFamilyChange = (_event: React.ChangeEvent<HTMLInputElement>, checked: boolean) => {
    const newFamily = checked ? 'dyslexic' : 'default';
    applyFontFamily(newFamily);
    setLocalPreferences({ ...localPreferences, fontFamily: newFamily });
  };

  const handleMenuStyleChange = (event: SelectChangeEvent<number>) => {
    const newStyle = Number(event.target.value) as MenuStyleVariant;
    applyMenuStyle(newStyle);
    setLocalPreferences({ ...localPreferences, menuStyle: newStyle });
  };

  /** Debounced color preview so the theme regenerates smoothly while dragging. */
  const handleCustomColorChange = useCallback(
    (field: 'customPrimary' | 'customSecondary', value: string) => {
      const updated = { ...localPreferences, [field]: value };
      setLocalPreferences(updated);
      applyCustomColors(
        updated.customPrimary ?? '#2a7a6e',
        updated.customSecondary ?? '#8b4c70',
        updated.customThemeBase ?? 'light',
      );
    },
    [localPreferences, applyCustomColors],
  );

  const handleCustomBaseChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newBase = event.target.value as 'light' | 'dark';
    setLocalPreferences({ ...localPreferences, customThemeBase: newBase });
    applyCustomColors(
      localPreferences.customPrimary ?? '#2a7a6e',
      localPreferences.customSecondary ?? '#8b4c70',
      newBase,
    );
  };

  const handleResetToDefaults = () => {
    const defaultTheme = 'light' as const;
    const defaultFontSize = 'medium' as const;
    const defaultFontFamily = 'default' as const;
    const defaultMenuStyle: MenuStyleVariant = 1;
    const defaultCustomBase = 'light' as const;
    const defaultPrimary = '#2a7a6e';
    const defaultSecondary = '#8b4c70';
    
    // Apply defaults for preview
    applyTheme(defaultTheme);
    applyFontSize(defaultFontSize);
    applyFontFamily(defaultFontFamily);
    applyMenuStyle(defaultMenuStyle);
    applyCustomColors(defaultPrimary, defaultSecondary, defaultCustomBase);
    
    setLocalPreferences({
      ...localPreferences,
      theme: defaultTheme,
      fontSize: defaultFontSize,
      fontFamily: defaultFontFamily,
      menuStyle: defaultMenuStyle,
      customThemeBase: defaultCustomBase,
      customPrimary: defaultPrimary,
      customSecondary: defaultSecondary,
      showPortrait: false,
      rulesTextAlign: 'left',
      rulesFont: 'default',
    });
  };

  // Don't render RadioGroups if local preferences are not initialized
  if (!hasInitialized && open) {
    return null;
  }

  return (
    <>
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby="user-preferences-modal-title"
    >
      <Box className="user-preferences-modal">
        <Typography id="user-preferences-modal-title" variant="h6" component="h2">
          User Preferences
        </Typography>

        {/* Responsive grid layout for preferences */}
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fit, minmax(200px, 1fr))' },
          gap: 3,
          mt: 2
        }}>
          <Box className="preferences-section">
            <FormControl component="fieldset">
              <FormLabel component="legend">Theme</FormLabel>
              <RadioGroup
                name="theme"
                value={localPreferences.theme}
                onChange={handleThemeChange}
              >
                <FormControlLabel value="light" control={<Radio />} label="Light" />
                <FormControlLabel value="dark" control={<Radio />} label="Dark" />
                <FormControlLabel value="custom" control={<Radio />} label="Custom" />
              </RadioGroup>
            </FormControl>

            {/* Custom theme colour pickers — shown only when "Custom" is selected */}
            {localPreferences.theme === 'custom' && (
              <Box sx={{ mt: 2, pl: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <FormControl component="fieldset" size="small">
                  <FormLabel component="legend">Base Mode</FormLabel>
                  <RadioGroup
                    row
                    name="customThemeBase"
                    value={localPreferences.customThemeBase ?? 'light'}
                    onChange={handleCustomBaseChange}
                  >
                    <FormControlLabel value="light" control={<Radio size="small" />} label="Light" />
                    <FormControlLabel value="dark" control={<Radio size="small" />} label="Dark" />
                  </RadioGroup>
                </FormControl>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="body2">Primary</Typography>
                  <input
                    type="color"
                    aria-label="Custom primary color"
                    value={localPreferences.customPrimary ?? '#2a7a6e'}
                    onChange={(e) => handleCustomColorChange('customPrimary', e.target.value)}
                    style={{ width: 40, height: 32, border: 'none', cursor: 'pointer', background: 'none' }}
                  />
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="body2">Secondary</Typography>
                  <input
                    type="color"
                    aria-label="Custom secondary color"
                    value={localPreferences.customSecondary ?? '#8b4c70'}
                    onChange={(e) => handleCustomColorChange('customSecondary', e.target.value)}
                    style={{ width: 40, height: 32, border: 'none', cursor: 'pointer', background: 'none' }}
                  />
                </Box>
              </Box>
            )}
          </Box>

          <Box className="preferences-section">
            <FormControl component="fieldset">
              <FormLabel component="legend">Font Size</FormLabel>
              <RadioGroup
                name="fontSize"
                value={localPreferences.fontSize}
                onChange={handleFontSizeChange}
              >
                <FormControlLabel 
                  value="small" 
                  control={<Radio />} 
                  label={<span style={{ fontSize: '14px' }}>Small</span>}
                />
                <FormControlLabel 
                  value="medium" 
                  control={<Radio />} 
                  label={<span style={{ fontSize: '16px' }}>Medium</span>}
                />
                <FormControlLabel 
                  value="large" 
                  control={<Radio />} 
                  label={<span style={{ fontSize: '18px' }}>Large</span>}
                />
              </RadioGroup>
            </FormControl>

            <FormControlLabel
              sx={{ mt: 1.5 }}
              control={
                <Switch
                  checked={localPreferences.fontFamily === 'dyslexic'}
                  onChange={handleFontFamilyChange}
                  slotProps={{ input: { 'aria-label': 'Enable easy-read font' } }}
                />
              }
              label={
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "'Lexend', sans-serif",
                  }}
                >
                  Easy-Read / Dyslexia Font
                </Typography>
              }
            />

            <FormControlLabel
              sx={{ mt: 1.5 }}
              control={
                <Switch
                  checked={localPreferences.showPortrait ?? false}
                  onChange={(_e, checked) =>
                    setLocalPreferences({ ...localPreferences, showPortrait: checked })
                  }
                  slotProps={{ input: { 'aria-label': 'Show character portrait' } }}
                />
              }
              label="Show Character Portrait"
            />
          </Box>

          <Box className="preferences-section">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend">Menu Style</FormLabel>
              <Select
                value={localPreferences.menuStyle ?? 1}
                onChange={handleMenuStyleChange}
                size="small"
                sx={{ mt: 1 }}
                slotProps={{ input: { 'aria-label': 'Menu style' } }}
              >
                {Object.entries(VARIANT_CONFIG).map(([id, cfg]) => (
                  <MenuItem key={id} value={Number(id)}>
                    {cfg.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <ScrollNavTriggerPreview variant={localPreferences.menuStyle ?? 1} />
          </Box>
        </Box>

        {/* Rules Page Section */}
        <Divider sx={{ mt: 3, mb: 2 }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
          Rules Page
        </Typography>
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fit, minmax(200px, 1fr))' },
          gap: 3,
        }}>
          <Box className="preferences-section">
            <FormControl component="fieldset">
              <FormLabel component="legend">Text Alignment</FormLabel>
              <RadioGroup
                name="rulesTextAlign"
                value={localPreferences.rulesTextAlign ?? 'left'}
                onChange={(e) =>
                  setLocalPreferences({
                    ...localPreferences,
                    rulesTextAlign: e.target.value as RulesTextAlign,
                  })
                }
              >
                <FormControlLabel value="left" control={<Radio />} label="Left" />
                <FormControlLabel value="center" control={<Radio />} label="Center" />
                <FormControlLabel value="right" control={<Radio />} label="Right" />
              </RadioGroup>
            </FormControl>
          </Box>

          <Box className="preferences-section">
            <FormControl component="fieldset" fullWidth>
              <FormLabel component="legend">Font</FormLabel>
              <Select
                value={localPreferences.rulesFont ?? 'default'}
                onChange={(e) =>
                  setLocalPreferences({
                    ...localPreferences,
                    rulesFont: e.target.value as RulesFont,
                  })
                }
                size="small"
                sx={{ mt: 1 }}
                slotProps={{ input: { 'aria-label': 'Rules page font' } }}
              >
                <MenuItem value="default">Default (Theme Font)</MenuItem>
                <MenuItem value="serif" sx={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>
                  Serif
                </MenuItem>
                <MenuItem value="sans-serif" sx={{ fontFamily: '"Helvetica Neue", Arial, sans-serif' }}>
                  Sans-Serif
                </MenuItem>
                <MenuItem value="monospace" sx={{ fontFamily: '"Fira Code", "Courier New", monospace' }}>
                  Monospace
                </MenuItem>
                <MenuItem value="alegreya" sx={{ fontFamily: '"Alegreya", serif' }}>
                  Alegreya
                </MenuItem>
                <MenuItem value="cinzel" sx={{ fontFamily: '"Cinzel", serif' }}>
                  Cinzel
                </MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>

        <Box className="button-container" sx={{ mt: 3 }}>
          <Button onClick={handleResetToDefaults} color="secondary" variant="outlined">
            Reset to Defaults
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button onClick={handleClose} color="secondary">Cancel</Button>
          <Button onClick={handleSave} color="primary" variant="contained">Save</Button>
        </Box>

        {/* Migration CTA — only for Google / Drive users */}
        {isSignedIn && (
          <>
            <Divider sx={{ mt: 3 }} />
            <Alert severity="info" sx={{ mt: 2 }} icon={<CloudSyncIcon />}
              action={
                <Button size="small" variant="outlined" startIcon={<CloudSyncIcon />}
                  onClick={() => setMigrationOpen(true)}>
                  Migrate
                </Button>
              }>
              Move your Drive characters, monsters &amp; party to the WordSmith database.
            </Alert>
          </>
        )}
      </Box>
    </Modal>

    <MigrationModal open={migrationOpen} onClose={() => setMigrationOpen(false)} />
    </>
  );
};

export default UserPreferencesModal; 