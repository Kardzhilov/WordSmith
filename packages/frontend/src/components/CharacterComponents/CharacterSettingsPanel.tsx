import { useState, useContext, useCallback, useRef } from 'react';
import {
    Box,
    Modal,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Typography,
    Button,
    TextField,
    useTheme,
    useMediaQuery,
} from '@mui/material';
import { FaArrowCircleDown, FaSave, FaEdit, FaTrashAlt, FaShareAlt, FaDownload, FaUpload } from 'react-icons/fa';
import CharacterModifiersBase from './CharacterModifiersBase';
import CharacterModifiersWords from './CharacterModifiersWords';
import CharacterModifiersGrowth from './CharacterModifiersGrowth';
import CharacterModifiersOther from './CharacterModifiersOther';
import ShareStatsModal from './ShareStatsModal';
import { Character } from '../../types/Character';
import { deleteFile } from '../../logic/utils';
import { apiRequest } from '../../services/apiClient';
import { useNavigate } from 'react-router-dom';
import { ActiveCharacterContext } from '../contexts/ActiveCharacter';
import { NativeAuthContext } from '../contexts/NativeAuthContext';
import { AuthContext } from '../contexts/AuthContextProvider';
import { processDelevel } from '../../services/characterService';
import { exportCharacter, importCharacter } from '../../logic/utils/characterImportExport';
import styles from './CharacterSettingsPanel.module.css';
import logger from '../../utils/logger';

interface CharacterSettingsPanelProps {
    character: Character;
    setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

/**
 * Settings actions and modals for a character: Save, Modify Values,
 * Share Stats, and Delete. Extracted from the old SideBar component so
 * it can be embedded inside the ScrollNav inline settings panel.
 */
const CharacterSettingsPanel = ({ character, setCharacter }: CharacterSettingsPanelProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isShareStatsModalOpen, setIsShareStatsModalOpen] = useState(false);
    const [isDelevelModalOpen, setIsDelevelModalOpen] = useState(false);
    const [levelsToDelevel, setLevelsToDelevel] = useState<string>('1');
    const [saveSuccess, setSaveSuccess] = useState<boolean | null>(null);
    const [importError, setImportError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const navigate = useNavigate();
    const { setCharacterToDefault, saveCharacter } = useContext(ActiveCharacterContext);
    const { user: nativeUser } = useContext(NativeAuthContext);
    const { isSignedIn } = useContext(AuthContext);
    const useApi = !!(nativeUser && !isSignedIn);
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
                if (useApi) {
                    await apiRequest(`/characters/${character.id}`, { method: 'DELETE' });
                } else {
                    await deleteFile(character.id);
                }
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
    }, [character.id, setCharacterToDefault, navigate, useApi]);

    const handleConfirmDelevel = useCallback(() => {
        const numLevels = parseInt(levelsToDelevel);
        if (isNaN(numLevels) || numLevels <= 0 || numLevels >= (character?.level || 1)) {
            alert('Invalid number of levels to de-level. Must be at least 1 and less than current level.');
            return;
        }
        if (!character) {
            alert('No active character found.');
            return;
        }

        const updatedCharacter = processDelevel(character, numLevels);
        setCharacter(updatedCharacter);
        saveCharacter()
            .then(() => logger.debug('Character saved after de-leveling.'))
            .catch((err: unknown) => logger.error('Error saving character after de-leveling:', err));
        setIsDelevelModalOpen(false);
        alert(`Character de-leveled by ${numLevels} levels. Review changes and save if necessary.`);
    }, [levelsToDelevel, character, setCharacter, saveCharacter]);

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
            // Reset file input so the same file can be re-selected
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    }, [setCharacter]);

    const AccordionSx = { mt: 2, '&:last-child': { mb: 2 } };

    return (
        <>
            {/* Action buttons */}
            <div className={styles.actionList}>
                <button className={styles.actionBtn} onClick={handleSaveClick} type="button">
                    <FaSave aria-hidden="true" />
                    <span>Save Character</span>
                </button>
                <button className={styles.actionBtn} onClick={() => setIsModalOpen(true)} type="button">
                    <FaEdit aria-hidden="true" />
                    <span>Modify Values</span>
                </button>
                {/* ShareStats is Drive-based — hidden for native users */}
                {!useApi && (
                <button className={styles.actionBtn} onClick={() => setIsShareStatsModalOpen(true)} type="button">
                    <FaShareAlt aria-hidden="true" />
                    <span>Share Stats with GM</span>
                </button>
                )}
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

            {/* Save feedback toast */}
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

            {/* Import error toast */}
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

            {/* Modify Values Modal */}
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
                    </Box>
                    <Box sx={{ mt: 2, p: 2, borderTop: '1px solid grey' }}>
                        <Button variant="outlined" color="warning" onClick={() => { setLevelsToDelevel('1'); setIsDelevelModalOpen(true); }} fullWidth>
                            De-level Character
                        </Button>
                    </Box>
                    <Button onClick={() => setIsModalOpen(false)} sx={{ mt: 2 }}>Close</Button>
                </Box>
            </Modal>

            {/* De-level Confirmation Modal */}
            <Modal open={isDelevelModalOpen} onClose={() => setIsDelevelModalOpen(false)}>
                <Box sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: isMobile ? '80vw' : '400px',
                    bgcolor: 'var(--ws-bg-input)',
                    boxShadow: 24,
                    p: 3,
                    borderRadius: 2,
                    textAlign: 'center',
                }}>
                    <Typography variant="h6" component="h2" gutterBottom>
                        Confirm De-level
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        This is not a mechanic of the system but is instead added in case you accidentally level up too high for example.
                        This action may be irreversible or have unintended consequences.
                    </Typography>
                    <TextField
                        label="Levels to De-level by"
                        type="number"
                        value={levelsToDelevel}
                        onChange={(e) => setLevelsToDelevel(e.target.value)}
                        slotProps={{ htmlInput: { min: 1, max: (character?.level || 1) - 1 } }}
                        variant="outlined"
                        fullWidth
                        sx={{ mb: 2 }}
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'space-around' }}>
                        <Button variant="outlined" onClick={() => setIsDelevelModalOpen(false)}>Cancel</Button>
                        <Button variant="contained" color="error" onClick={handleConfirmDelevel}>
                            Confirm De-level
                        </Button>
                    </Box>
                </Box>
            </Modal>

            {/* Share Stats Modal */}
            <ShareStatsModal
                open={isShareStatsModalOpen}
                onClose={() => setIsShareStatsModalOpen(false)}
                character={character}
                setCharacter={setCharacter}
            />

            {/* Delete Confirmation Modal */}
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
        </>
    );
};

export default CharacterSettingsPanel;
