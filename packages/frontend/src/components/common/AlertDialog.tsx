import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';

interface AlertDialogProps {
  open: boolean;
  title?: string;
  message: string;
  severity?: 'info' | 'warning' | 'error' | 'success';
  onClose: () => void;
}

/** Accessible MUI-based replacement for window.alert. */
const AlertDialog: React.FC<AlertDialogProps> = ({
  open,
  title,
  message,
  severity = 'info',
  onClose,
}) => {
  const defaultTitle =
    severity === 'error' ? 'Error' : severity === 'warning' ? 'Warning' : severity === 'success' ? 'Success' : 'Notice';
  const color: 'primary' | 'error' | 'warning' | 'success' | 'info' =
    severity === 'info' ? 'primary' : severity;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{title ?? defaultTitle}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color={color} variant="contained" size="small" autoFocus>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AlertDialog;
