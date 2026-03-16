import { useState, useCallback } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Slider,
  Typography,
} from '@mui/material';
import styles from './PortraitCropModal.module.css';

const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

interface PortraitCropModalProps {
  /** The image file selected by the user. */
  file: File | null;
  /** Whether the modal is open. */
  open: boolean;
  /** Called when the user cancels or closes the modal. */
  onClose: () => void;
  /** Called with the cropped image blob when the user confirms. */
  onConfirm: (croppedBlob: Blob) => void;
}

/**
 * Produce a cropped image blob from a source image URL and crop area.
 * Renders to an off-screen canvas and exports as WebP.
 */
function getCroppedImage(imageSrc: string, crop: Area): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => {
      const canvas = document.createElement('canvas');
      canvas.width = crop.width;
      canvas.height = crop.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      ctx.drawImage(
        image,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height,
      );

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas toBlob produced null'));
          }
        },
        'image/webp',
        0.9,
      );
    });
    image.addEventListener('error', () => reject(new Error('Failed to load image')));
    image.src = imageSrc;
  });
}

const PortraitCropModal: React.FC<PortraitCropModalProps> = ({
  file,
  open,
  onClose,
  onConfirm,
}) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Build an object URL for the selected file
  const imageSrc = file ? URL.createObjectURL(file) : '';

  const onCropComplete = useCallback((_croppedArea: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!croppedAreaPixels || !imageSrc) return;

    setIsProcessing(true);
    setError(null);
    try {
      const blob = await getCroppedImage(imageSrc, croppedAreaPixels);
      onConfirm(blob);
    } catch {
      setError('Failed to crop image. Please try a different file.');
    } finally {
      setIsProcessing(false);
    }
  }, [croppedAreaPixels, imageSrc, onConfirm]);

  const handleClose = useCallback(() => {
    // Revoke the object URL to free memory
    if (imageSrc) URL.revokeObjectURL(imageSrc);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setError(null);
    onClose();
  }, [imageSrc, onClose]);

  // Validate file size on open
  const fileTooLarge = file ? file.size > MAX_FILE_SIZE_BYTES : false;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="portrait-crop-dialog-title"
    >
      <DialogTitle id="portrait-crop-dialog-title">Crop Portrait</DialogTitle>
      <DialogContent>
        {fileTooLarge ? (
          <Typography className={styles.errorText}>
            File is too large (max {MAX_FILE_SIZE_MB}MB). Please choose a smaller image.
          </Typography>
        ) : file ? (
          <>
            <div className={styles.cropContainer}>
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className={styles.controls}>
              <label htmlFor="portrait-zoom-slider">Zoom</label>
              <Slider
                id="portrait-zoom-slider"
                value={zoom}
                min={1}
                max={3}
                step={0.05}
                onChange={(_e, val) => setZoom(val as number)}
                aria-label="Zoom"
                size="small"
                sx={{ flex: 1 }}
              />
            </div>
            {error && (
              <Typography className={styles.errorText}>{error}</Typography>
            )}
          </>
        ) : null}
      </DialogContent>
      <DialogActions className={styles.actions}>
        <Button onClick={handleClose}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleConfirm}
          disabled={fileTooLarge || !croppedAreaPixels || isProcessing}
        >
          {isProcessing ? 'Cropping…' : 'Confirm'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PortraitCropModal;
