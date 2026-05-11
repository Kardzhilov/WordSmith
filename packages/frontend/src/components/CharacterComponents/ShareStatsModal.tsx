import React, { useState } from 'react';
import {
    Box,
    Typography,
    Button,
    Modal,
    TextField,
    IconButton,
    Alert,
    CircularProgress,
    useTheme,
    useMediaQuery,
} from '@mui/material';
import { FaCopy, FaTimes } from 'react-icons/fa';
import { Character } from '../../types/Character';
import { enableStatSharing, disableStatSharing, getShareLink } from '../../logic/utils';
import logger from '../../utils/logger';

type ShareStatsModalProps = {
    open: boolean;
    onClose: () => void;
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
};

const ShareStatsModal: React.FC<ShareStatsModalProps> = ({
    open,
    onClose,
    character,
    setCharacter,
}) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copySuccess, setCopySuccess] = useState(false);
    const [shareLink, setShareLink] = useState<string | null>(
        character.sharingInfo?.shareLink || null
    );

    const isSharing = character.sharingInfo?.isSharing || false;

    const handleEnableSharing = async () => {
        setIsLoading(true);
        setError(null);
        try {
            const sharingInfo = await enableStatSharing(character);
            const updatedCharacter = {
                ...character,
                sharingInfo,
            };
            setCharacter(updatedCharacter);
            
            // Get the share link
            const link = await getShareLink(sharingInfo);
            setShareLink(link);
        } catch (err) {
            logger.error('Failed to enable stat sharing:', err);
            setError(err instanceof Error ? err.message : 'Failed to enable sharing');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisableSharing = async () => {
        if (!character.sharingInfo) return;
        
        setIsLoading(true);
        setError(null);
        try {
            // Delete the shared file
            await disableStatSharing(character.sharingInfo, true);
            
            const updatedCharacter = {
                ...character,
                sharingInfo: {
                    isSharing: false,
                },
            };
            setCharacter(updatedCharacter);
            setShareLink(null);
        } catch (err) {
            logger.error('Failed to disable stat sharing:', err);
            setError(err instanceof Error ? err.message : 'Failed to disable sharing');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopyLink = () => {
        if (shareLink) {
            navigator.clipboard.writeText(shareLink);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        }
    };

    const handleClose = () => {
        setError(null);
        setCopySuccess(false);
        onClose();
    };

    return (
        <Modal open={open} onClose={handleClose}>
            <Box
                sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: isMobile ? '90vw' : '500px',
                    bgcolor: 'var(--ws-modal-bg)',
                    boxShadow: 24,
                    p: isMobile ? 2 : 3,
                    borderRadius: 2,
                }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h5" component="h2">
                        Share Stats with GM
                    </Typography>
                    <IconButton onClick={handleClose} size="small">
                        <FaTimes />
                    </IconButton>
                </Box>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                {copySuccess && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                        Link copied to clipboard!
                    </Alert>
                )}

                <Typography variant="body2" sx={{ mb: 2 }}>
                    {isSharing
                        ? 'Your character stats are being shared. Give this link to your Game Master so they can view your stats in real-time.'
                        : 'Enable stat sharing to generate a link that allows your Game Master to view your character stats in real-time. Your stats will automatically update as you play.'}
                </Typography>

                {isSharing && shareLink && (
                    <Box sx={{ mb: 2 }}>
                        <TextField
                            fullWidth
                            label="Share Link"
                            value={shareLink}
                            slotProps={{
                                input: {
                                    readOnly: true,
                                    endAdornment: (
                                        <IconButton onClick={handleCopyLink} edge="end">
                                            <FaCopy />
                                        </IconButton>
                                    ),
                                }
                            }}
                            sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                            This link allows read-only access to your character stats. Anyone with this link can view
                            your stats, but cannot modify them.
                        </Typography>
                    </Box>
                )}

                <Typography variant="body2" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Shared Stats:
                </Typography>
                <Typography variant="body2" sx={{ mb: 2, ml: 2 }}>
                    • Character Name<br />
                    • Level & XP<br />
                    • Health (current/max)<br />
                    • Stamina (current/max)<br />
                    • Defence, Regen, Speed<br />
                    • Known Words
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button onClick={handleClose} variant="outlined">
                        Close
                    </Button>
                    {isSharing ? (
                        <Button
                            onClick={handleDisableSharing}
                            variant="contained"
                            color="error"
                            disabled={isLoading}
                        >
                            {isLoading ? <CircularProgress size={24} /> : 'Disable Sharing'}
                        </Button>
                    ) : (
                        <Button
                            onClick={handleEnableSharing}
                            variant="contained"
                            color="primary"
                            disabled={isLoading}
                        >
                            {isLoading ? <CircularProgress size={24} /> : 'Enable Sharing'}
                        </Button>
                    )}
                </Box>
            </Box>
        </Modal>
    );
};

export default ShareStatsModal;
