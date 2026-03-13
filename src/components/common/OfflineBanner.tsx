import { useContext, useState } from 'react';
import Alert from '@mui/material/Alert';
import Collapse from '@mui/material/Collapse';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { ConnectivityContext } from '../../contexts/ConnectivityContext';

export type SyncStatus = 'idle' | 'syncing' | 'done' | 'error';

interface OfflineBannerProps {
    syncStatus: SyncStatus;
    pendingCount: number;
}

const OfflineBanner: React.FC<OfflineBannerProps> = ({ syncStatus, pendingCount }) => {
    const { isOnline } = useContext(ConnectivityContext);
    const [dismissed, setDismissed] = useState(false);

    // Reset dismissed state when connectivity changes
    const showOffline = !isOnline && !dismissed;
    const showSyncing = isOnline && syncStatus === 'syncing';
    const showDone = isOnline && syncStatus === 'done';
    const showError = isOnline && syncStatus === 'error';
    const showBanner = showOffline || showSyncing || showDone || showError;

    if (!showBanner) return null;

    let severity: 'warning' | 'info' | 'success' | 'error' = 'warning';
    let message = '';

    if (showOffline) {
        severity = 'warning';
        message = pendingCount > 0
            ? `You're offline — ${pendingCount} unsaved change${pendingCount > 1 ? 's' : ''} will sync when you reconnect`
            : "You're offline — changes will sync when you reconnect";
    } else if (showSyncing) {
        severity = 'info';
        message = 'Syncing changes to Drive...';
    } else if (showDone) {
        severity = 'success';
        message = 'All changes synced';
    } else if (showError) {
        severity = 'error';
        message = 'Sync failed — will retry when possible';
    }

    return (
        <Collapse in={showBanner}>
            <Box role="status" aria-live="polite">
                <Alert
                    severity={severity}
                    icon={showSyncing ? <CircularProgress size={20} /> : undefined}
                    action={
                        showOffline ? (
                            <IconButton
                                aria-label="Dismiss offline banner"
                                color="inherit"
                                size="small"
                                onClick={() => setDismissed(true)}
                            >
                                <CloseIcon fontSize="inherit" />
                            </IconButton>
                        ) : undefined
                    }
                    sx={{ borderRadius: 0 }}
                >
                    {message}
                </Alert>
            </Box>
        </Collapse>
    );
};

export default OfflineBanner;
