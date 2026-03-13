import { useState, useEffect, useCallback } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';

const UpdatePrompt: React.FC = () => {
    const [open, setOpen] = useState(false);

    const handleUpdate = useCallback(() => {
        const updateSW = (window as unknown as Record<string, unknown>).__updateSW as
            ((reloadPage?: boolean) => Promise<void>) | undefined;
        if (updateSW) {
            updateSW(true);
        }
        setOpen(false);
    }, []);

    useEffect(() => {
        const onUpdateAvailable = () => setOpen(true);
        window.addEventListener('sw-update-available', onUpdateAvailable);
        return () => window.removeEventListener('sw-update-available', onUpdateAvailable);
    }, []);

    return (
        <Snackbar
            open={open}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
            <Alert
                severity="info"
                variant="filled"
                action={
                    <Button color="inherit" size="small" onClick={handleUpdate}>
                        Reload
                    </Button>
                }
            >
                A new version of WordSmith is available
            </Alert>
        </Snackbar>
    );
};

export default UpdatePrompt;
