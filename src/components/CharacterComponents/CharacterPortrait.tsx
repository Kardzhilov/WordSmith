import { useState, useRef, useCallback, useEffect } from 'react';
import {
  CircularProgress,
  Dialog,
  DialogContent,
  DialogActions,
  Button,
} from '@mui/material';
import { FaCamera, FaUserCircle, FaTrashAlt, FaExchangeAlt } from 'react-icons/fa';
import PortraitCropModal from './PortraitCropModal';
import { uploadImageFile, getImageBlobUrl, deleteFile } from '../../services/driveService';
import { ensureImagesFolderExists } from '../../logic/utils/driveFolderUtils';
import { Character } from '../../types/Character';
import logger from '../../utils/logger';
import styles from './CharacterPortrait.module.css';

interface CharacterPortraitProps {
  character: Character;
  setCharacter: React.Dispatch<React.SetStateAction<Character>>;
}

const CharacterPortrait: React.FC<CharacterPortraitProps> = ({ character, setCharacter }) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load the portrait image when the character's portraitFileId changes
  useEffect(() => {
    const portraitId = character.portraitFileId;

    if (!portraitId) {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getImageBlobUrl(portraitId)
      .then((url) => {
        if (cancelled) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        setBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      })
      .catch((err) => {
        logger.warn('Failed to load portrait image:', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [character.portraitFileId]);

  // Clean up blob URL on unmount
  useEffect(() => {
    return () => {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, []);

  const handleAvatarClick = useCallback(() => {
    if (blobUrl) {
      setPreviewOpen(true);
    } else {
      fileInputRef.current?.click();
    }
  }, [blobUrl]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (blobUrl) {
        setPreviewOpen(true);
      } else {
        fileInputRef.current?.click();
      }
    }
  }, [blobUrl]);

  const handleFileSelected = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setCropModalOpen(true);

    // Reset file input so the same file can be re-selected later
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleCropConfirm = useCallback(async (croppedBlob: Blob) => {
    setCropModalOpen(false);
    setSelectedFile(null);
    setIsUploading(true);

    try {
      // Ensure the Images folder exists
      const imagesFolderId = await ensureImagesFolderExists();

      // Build a human-readable filename
      const charName = character.name?.trim() || 'character';
      const safeName = charName.replace(/[^a-zA-Z0-9_-]/g, '_');
      const fileName = `${safeName}-portrait.webp`;

      // Upload the cropped image
      const newFileId = await uploadImageFile(fileName, croppedBlob, imagesFolderId);

      // Delete old portrait file from Drive if replacing
      const oldPortraitId = character.portraitFileId;
      if (oldPortraitId) {
        try {
          await deleteFile(oldPortraitId);
        } catch (err) {
          logger.warn('Failed to delete old portrait:', err);
        }
      }

      // Revoke old blob URL and display the new one immediately
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(croppedBlob);
      });

      // Update character state with the new portrait file ID (triggers autosave)
      setCharacter((prev) => ({
        ...prev,
        portraitFileId: newFileId,
      }));

      logger.debug('Portrait uploaded successfully:', newFileId);
    } catch (err) {
      logger.error('Failed to upload portrait:', err);
    } finally {
      setIsUploading(false);
    }
  }, [character.name, character.portraitFileId, setCharacter]);

  const handleCropCancel = useCallback(() => {
    setCropModalOpen(false);
    setSelectedFile(null);
  }, []);

  const handleChangeFromPreview = useCallback(() => {
    setPreviewOpen(false);
    fileInputRef.current?.click();
  }, []);

  const handleDeletePortrait = useCallback(async () => {
    setPreviewOpen(false);

    const portraitId = character.portraitFileId;
    if (portraitId) {
      try {
        await deleteFile(portraitId);
      } catch (err) {
        logger.warn('Failed to delete portrait from Drive:', err);
      }
    }

    setBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    setCharacter((prev) => {
      const updated = { ...prev };
      delete updated.portraitFileId;
      return updated;
    });
  }, [character.portraitFileId, setCharacter]);

  const showSpinner = isLoading || isUploading;

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.avatar}
        onClick={handleAvatarClick}
        onKeyDown={handleKeyDown}
        role="button"
        tabIndex={0}
        aria-label={blobUrl ? 'View character portrait' : 'Upload character portrait'}
      >
        {showSpinner ? (
          <CircularProgress size={32} className={styles.spinner} />
        ) : blobUrl ? (
          <img
            src={blobUrl}
            alt={`${character.name || 'Character'} portrait`}
            className={styles.avatarImage}
          />
        ) : (
          <span className={styles.placeholder}>
            <FaUserCircle aria-hidden="true" />
          </span>
        )}
      </div>

      {/* Camera badge overlay */}
      <span className={styles.uploadOverlay} aria-hidden="true">
        <FaCamera />
      </span>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        style={{ display: 'none' }}
        aria-hidden="true"
      />

      <PortraitCropModal
        file={selectedFile}
        open={cropModalOpen}
        onClose={handleCropCancel}
        onConfirm={handleCropConfirm}
      />

      {/* Full-size portrait preview modal */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="portrait-preview-title"
      >
        <DialogContent className={styles.previewContent}>
          {blobUrl && (
            <img
              src={blobUrl}
              alt={`${character.name || 'Character'} portrait`}
              className={styles.previewImage}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button
            color="error"
            startIcon={<FaTrashAlt aria-hidden="true" />}
            onClick={handleDeletePortrait}
          >
            Delete
          </Button>
          <Button
            variant="contained"
            startIcon={<FaExchangeAlt aria-hidden="true" />}
            onClick={handleChangeFromPreview}
          >
            Change
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default CharacterPortrait;
