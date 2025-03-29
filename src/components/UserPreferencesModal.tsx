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
  const { preferences, setPreferences, savePreferences } = useContext(UserPreferencesContext);
  const [localPreferences, setLocalPreferences] = useState({ ...preferences });

  useEffect(() => {
    if (open) {
      setLocalPreferences({ ...preferences });
    }
  }, [open, preferences]);

  const handleClose = () => {
    setOpen(false);
  };

  const handleSave = async () => {
    setPreferences(localPreferences);
    await savePreferences();
    setOpen(false);
  };

  const handleThemeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setLocalPreferences({
      ...localPreferences,
      theme: event.target.value as 'light' | 'dark'
    });
  };

  const handleFontSizeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setLocalPreferences({
      ...localPreferences,
      fontSize: event.target.value as 'small' | 'medium' | 'large'
    });
  };

  const handleToggleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setLocalPreferences({
      ...localPreferences,
      [event.target.name]: event.target.checked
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

        <Box className="button-container">
          <Button onClick={handleClose} color="secondary">Cancel</Button>
          <Button onClick={handleSave} color="primary">Save</Button>
        </Box>
      </Box>
    </Modal>
  );
};

export default UserPreferencesModal; 