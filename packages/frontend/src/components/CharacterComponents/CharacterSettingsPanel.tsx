import { useState, useContext, useCallback, useRef } from 'react';
import {
    Box,
    Modal,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Typography,
    Button,
    useTheme,
    useMediaQuery,
} from '@mui/material';
import { FaArrowCircleDown, FaSave, FaEdit, FaTrashAlt, FaDownload, FaUpload } from 'react-icons/fa';
import CharacterModifiersBase from './CharacterModifiersBase';
import CharacterModifiersWords from './CharacterModifiersWords';
import CharacterModifiersGrowth from './CharacterModifiersGrowth';
import CharacterModifiersOther from './CharacterModifiersOther';
import CharacterHistoryPanel from './CharacterHistoryPanel';
import { Character } from '../../types/Character';
import { apiRequest } from '../../services/apiClient';
import { useNavigate } from 'react-router-dom';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { exportCharacter, importCharacter } from '../../logic/utils/characterImportExport';
import AlertDialog from '../common/AlertDialog';
import styles from './CharacterSettingsPanel.module.css';
import logger from '../../utils/logger';

interface CharacterSettingsPanelProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const CharacterSettingsPanel = ({ character, setCharacter }: CharacterSettingsPanelProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState<boolean | null>(null);
    const [importError, setImportError] = useState<string | null>(null);
    const [notice, setNotice] = useState<{ message: string; severity: 'info' | 'warning' | 'error' | 'success' } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const navigate = useNavigate();
    const { setCharacterToDefault, saveCharacter } = useContext(ActiveCharacterContext);
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const handleSaveClick = useCallback(async () => {
        try {
            await saveCharacter();
            setSaveSuccess(true);
            setTimeout(() => setSaveSuccess(null), 3000);
        } catch (error) {
            logger.error('Error saving character:', error);
            setSaveSuccess(false);
            setTimeout(() => setSaveSuccess(null), 3000);
        }
    }, [saveCharacter]);

    const handleConfirmDelete = useCallback(async () => {
        try {
            if (character.id) {
                await apiRequest(`/characters/${character.id}`, { method: 'DELETE' });
                logger.debug('Character deleted successfully');
            } else {
                logger.error('Character ID is undefined');
            }
            setCharacterToDefault();
            setIsDeleteModalOpen(false);
            navigate('/characters');
        } catch (error) {
            logger.error('Error deleting character:', error);
        }
    }, [character.id, setCharacterToDefault, navigate]);

    const handleRollback = useCallback((rolledBack: unknown) => {
        if (rolledBack && typeof rolledBack === 'object') {
            setCharacter(rolledBack as Character);
            setNotice({ message: 'Rolled back to a prior state.', severity: 'success' });
        }
    }, [setCharacter]);

    const handleExport = useCallback(() => {
        exportCharacter(character);
    }, [character]);

    const handleImportClick = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    const handleFileSelected = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setImportError(null);
            const imported = await importCharacter(file);
            setCharacter(imported);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Import failed.';
            setImportError(message);
            setTimeout(() => setImportError(null), 5000);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }, [setCharacter]);

    const AccordionSx = { mt: 2, '&:last-child': { mb: 2 } };

    return (
        <>
            <div className={styles.actionList}>
                <button className={styles.actionBtn} onClick={handleSaveClick} type="button">
                    <FaSave aria-hidden="true" />
                    <span>Save Character</span>
                </button>
                <button className={styles.actionBtn} onClick={() => setIsModalOpen(true)} type="button">
                    <FaEdit aria-hidden="true" />
                    <span>Modify Values</span>
                </button>
                <button className={styles.actionBtn} onClick={handleExport} type="button">
                    <FaDownload aria-hidden="true" />
                    <span>Export Character</span>
                </button>
                <button className={styles.actionBtn} onClick={handleImportClick} type="button">
                    <FaUpload aria-hidden="true" />
                    <span>Import Character</span>
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleFileSelected}
                    style={{ display: 'none' }}
                    aria-label="Import character file"
                />
                <button
                    className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                    onClick={() => setIsDeleteModalOpen(true)}
                    type="button"
                >
                    <FaTrashAlt aria-hidden="true" />
                    <span>Delete Character</span>
                </button>
            </div>

            {saveSuccess !== null && (
                <Box
                    role="status"
                    aria-live="polite"
                    sx={{
                        position: 'fixed',
                        bottom: 80,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        bgcolor: saveSuccess ? 'success.main' : 'error.main',
                        color: 'white',
                        px: 2,
                        py: 0.5,
                        borderRadius: 1,
                        fontSize: '0.875rem',
                        zIndex: 1500,
                    }}
                >
                    {saveSuccess ? 'Saved!' : 'Save failed!'}
                </Box>
            )}

            {importError && (
                <Box
                    role="alert"
                    aria-live="assertive"
                    sx={{
                        position: 'fixed',
                        bottom: 120,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        bgcolor: 'error.main',
                        color: 'white',
                        px: 2,
                        py: 0.5,
                        borderRadius: 1,
                        fontSize: '0.875rem',
                        zIndex: 1500,
                    }}
                >
                    {importError}
                </Box>
            )}

            <Modal open={isModalOpen} onClose={() => setIsModalOpen(false)} aria-labelledby="modify-values-title">
                <Box sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: isMobile ? '90vw' : '60vw',
                    maxWidth: '800px',
                    maxHeight: '90vh',
                    bgcolor: 'var(--ws-modal-bg)',
                    boxShadow: 24,
                    p: isMobile ? 2 : 3,
                    borderRadius: 2,
                    display: 'flex',
                    flexDirection: 'column',
                }}>
                    <Typography id="modify-values-title" variant="h5" component="h2" gutterBottom sx={{ textAlign: 'center' }}>
                        Modify Character Values
                    </Typography>
                    <Box sx={{ overflowY: 'auto', flexGrow: 1 }}>
                        <Accordion sx={AccordionSx}>
                            <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                <Typography>Base Stats</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <CharacterModifiersBase character={character} setCharacter={setCharacter} />
                            </AccordionDetails>
                        </Accordion>
                        <Accordion sx={AccordionSx}>
                            <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                <Typography>Words</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <CharacterModifiersWords character={character} setCharacter={setCharacter} />
                            </AccordionDetails>
                        </Accordion>
                        <Accordion sx={AccordionSx}>
                            <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                <Typography>Growth Stats</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <CharacterModifiersGrowth character={character} setCharacter={setCharacter} />
                            </AccordionDetails>
                        </Accordion>
                        <Accordion sx={AccordionSx}>
                            <AccordionSummary expandIcon={<FaArrowCircleDown />}>
                                <Typography>Other Modifiers</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <CharacterModifiersOther character={character} setCharacter={setCharacter} />
                            </AccordionDetails>
                        </Accordion>
                        <Accordion sx={AccordionSx}>
                            <AccordionSummary expandIcon={<FaArrowCircleDown />}
                                aria-controls="level-up-history-content" id="level-up-history-header">
                                <Typography>Level-up History</Typography>
                            </AccordionSummary>
                            <AccordionDetails id="level-up-history-content">
                                {character.id ? (
                                    <CharacterHistoryPanel
                                        characterId={character.id}
                                        onRollback={handleRollback}
                                    />
                                ) : (
                                    <Typography color="text.secondary">
                                        Save the character first to start recording history.
                                    </Typography>
                                )}
                            </AccordionDetails>
                        </Accordion>
                    </Box>
                    <Button onClick={() => setIsModalOpen(false)} sx={{ mt: 2 }}>Close</Button>
                </Box>
            </Modal>

            <Modal open={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)}>
                <Box sx={{
                    width: 400,
                    margin: 'auto',
                    mt: '20%',
                    p: 2,
                    backgroundColor: 'var(--ws-modal-bg)',
                    color: 'var(--ws-text-primary)',
                    borderRadius: 1,
                    textAlign: 'center',
                }}>
                    <Typography variant="h6">Confirm Delete</Typography>
                    <Typography variant="body1" sx={{ mt: 2 }}>
                        Are you sure you want to delete this character?
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'center', gap: '16px', mt: 2 }}>
                        <Button variant="contained" color="error" onClick={handleConfirmDelete}>
                            Delete
                        </Button>
                        <Button variant="contained" onClick={() => setIsDeleteModalOpen(false)}>
                            Cancel
                        </Button>
                    </Box>
                </Box>
            </Modal>
            <AlertDialog
                open={notice !== null}
                message={notice?.message ?? ''}
                severity={notice?.severity ?? 'info'}
                onClose={() => setNotice(null)}
            />
        </>
    );
};

export default CharacterSettingsPanel;
