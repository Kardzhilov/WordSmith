import React, { useContext, useEffect, useState } from 'react';
import { 
  Box, 
  Button, 
  FormControl, 
  FormControlLabel, 
  FormLabel, 
  Modal, 
  Radio, 
  RadioGroup, 
  Typography
} from '@mui/material';
import { UserPreferencesContext } from './contexts/UserPreferencesContext';
import './UserPreferencesModal.css';

interface UserPreferencesModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const UserPreferencesModal: React.FC<UserPreferencesModalProps> = ({ open, setOpen }) => {
  const { 
    preferences, 
    setPreferences, 
    savePreferences,
    applyTheme,
    applyFontSize,
    applySidebarPosition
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
    applySidebarPosition(preferences.sidebarPosition);
    setOpen(false);
  };

  const handleSave = async () => {
    // Apply all settings
    applyTheme(localPreferences.theme);
    applyFontSize(localPreferences.fontSize);
    applySidebarPosition(localPreferences.sidebarPosition);
    
    // Then set the preferences and save
    setPreferences(localPreferences);
    await savePreferences();
    setOpen(false);
  };

  const handleThemeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newTheme = event.target.value as 'light' | 'dark';
    
    // Apply theme in real-time for preview
    applyTheme(newTheme);
    
    setLocalPreferences({
      ...localPreferences,
      theme: newTheme
    });
  };

  const handleFontSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFontSize = event.target.value as 'small' | 'medium' | 'large';
    
    // Apply font size in real-time for preview
    applyFontSize(newFontSize);
    
    setLocalPreferences({
      ...localPreferences,
      fontSize: newFontSize
    });
  };

  const handleSidebarPositionChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newPosition = event.target.value as 'left' | 'right';
    
    // Apply sidebar position in real-time for preview
    applySidebarPosition(newPosition);
    
    setLocalPreferences({
      ...localPreferences,
      sidebarPosition: newPosition
    });
  };

  const handleResetToDefaults = () => {
    const defaultTheme = 'light';
    const defaultFontSize = 'medium';
    const defaultSidebarPosition = 'right';
    
    // Apply defaults for preview
    applyTheme(defaultTheme);
    applyFontSize(defaultFontSize);
    applySidebarPosition(defaultSidebarPosition);
    
    setLocalPreferences({
      ...localPreferences,
      theme: defaultTheme,
      fontSize: defaultFontSize,
      sidebarPosition: defaultSidebarPosition
    });
  };

  // Don't render RadioGroups if local preferences are not initialized
  if (!hasInitialized && open) {
    return null;
  }

  return (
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
              </RadioGroup>
            </FormControl>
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
                  label={<span style={{ fontSize: '12px' }}>Small</span>}
                />
                <FormControlLabel 
                  value="medium" 
                  control={<Radio />} 
                  label={<span style={{ fontSize: '14px' }}>Medium</span>}
                />
                <FormControlLabel 
                  value="large" 
                  control={<Radio />} 
                  label={<span style={{ fontSize: '16px' }}>Large</span>}
                />
              </RadioGroup>
            </FormControl>
          </Box>

          <Box className="preferences-section">
            <FormControl component="fieldset">
              <FormLabel component="legend">Sidebar Position</FormLabel>
              <RadioGroup
                name="sidebarPosition"
                value={localPreferences.sidebarPosition}
                onChange={handleSidebarPositionChange}
              >
                <FormControlLabel value="right" control={<Radio />} label="Right Side" />
                <FormControlLabel value="left" control={<Radio />} label="Left Side" />
              </RadioGroup>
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
      </Box>
    </Modal>
  );
};

export default UserPreferencesModal; 