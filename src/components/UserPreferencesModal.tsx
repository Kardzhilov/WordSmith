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
  Switch, 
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
    applyFontSize 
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
    setOpen(false);
  };

  const handleSave = async () => {
    // First update the theme and font size
    applyTheme(localPreferences.theme);
    applyFontSize(localPreferences.fontSize);
    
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

  const handleToggleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setLocalPreferences({
      ...localPreferences,
      [event.target.name]: event.target.checked
    });
  };

  const handleResetToDefaults = () => {
    const defaultTheme = 'light';
    const defaultFontSize = 'medium';
    
    // Apply defaults for preview
    applyTheme(defaultTheme);
    applyFontSize(defaultFontSize);
    
    setLocalPreferences({
      ...localPreferences,
      theme: defaultTheme,
      fontSize: defaultFontSize
    });
  };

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
              <FormControlLabel value="small" control={<Radio />} label="Small" />
              <FormControlLabel value="medium" control={<Radio />} label="Medium" />
              <FormControlLabel value="large" control={<Radio />} label="Large" />
            </RadioGroup>
          </FormControl>
        </Box>

        <Box className="preferences-section">
          <FormControlLabel
            control={
              <Switch
                checked={localPreferences.notificationsEnabled}
                onChange={handleToggleChange}
                name="notificationsEnabled"
              />
            }
            label="Enable Notifications"
          />

          <FormControlLabel
            control={
              <Switch
                checked={localPreferences.autoSave}
                onChange={handleToggleChange}
                name="autoSave"
              />
            }
            label="Auto Save"
          />
        </Box>

        <Box className="button-container">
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