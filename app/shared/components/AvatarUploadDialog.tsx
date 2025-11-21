'use client';

import React, { useState, useCallback, useRef } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { Modal, Button, Slider, Stack, Group, Text } from '@/shared/ui';
import { Upload, ZoomIn, ZoomOut } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

interface AvatarUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (
    imageData: string,
    filename: string,
    cropArea: { x: number; y: number; width: number; height: number }
  ) => Promise<void>;
  type?: 'avatar' | 'banner';
  title?: string;
  existingImageUrl?: string; // For re-cropping existing images
}

export function AvatarUploadDialog({
  open,
  onOpenChange,
  onUpload,
  type = 'avatar',
  title = 'Upload Photo',
  existingImageUrl,
}: AvatarUploadDialogProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [uploading, setUploading] = useState(false);
  const [filename, setFilename] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing image when dialog opens for re-cropping
  React.useEffect(() => {
    if (open && existingImageUrl) {
      setSelectedImage(existingImageUrl);
      setFilename('existing-avatar.jpg');
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    }
  }, [open, existingImageUrl]);

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      notifications.show({ title: 'Error', message: 'Please select an image file', color: 'red' });
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      notifications.show({
        title: 'Error',
        message: 'File size must be less than 5MB',
        color: 'red',
      });
      return;
    }

    setFilename(file.name);

    // Read file as data URL
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedImage || !croppedAreaPixels) return;

    setUploading(true);
    try {
      await onUpload(selectedImage, filename, {
        x: croppedAreaPixels.x,
        y: croppedAreaPixels.y,
        width: croppedAreaPixels.width,
        height: croppedAreaPixels.height,
      });

      // Reset state
      setSelectedImage(null);
      setFilename('');
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCroppedAreaPixels(null);

      onOpenChange(false);
    } catch (error) {
      console.error('Upload failed:', error);
      notifications.show({
        title: 'Error',
        message: 'Upload failed. Please try again.',
        color: 'red',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setSelectedImage(null);
    setFilename('');
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    onOpenChange(false);
  };

  const aspect = type === 'avatar' ? 1 : 3; // 1:1 for avatar, 3:1 for banner

  return (
    <Modal opened={open} onClose={() => onOpenChange(false)} title={title} size="xl" centered>
      <Stack gap="lg">
        {!selectedImage ? (
          <div className="border-base-content/25 bg-base-200/20 flex flex-col items-center justify-center space-y-4 rounded-lg border-2 border-dashed py-16">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Upload className="text-base-content/60/50 h-12 w-12" />
            <Stack gap="sm" align="center">
              <Button onClick={() => fileInputRef.current?.click()} size="lg">
                Choose Photo
              </Button>
              <Text size="sm" variant="muted">
                PNG, JPG, or WebP (max 5MB)
              </Text>
            </Stack>
          </div>
        ) : (
          <>
            {/* Cropper Area */}
            <div className="bg-base-200 border-base-300 relative aspect-video max-h-[60vh] w-full overflow-hidden rounded-lg border-2">
              <Cropper
                image={selectedImage}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
                cropShape={type === 'avatar' ? 'round' : 'rect'}
              />
            </div>

            {/* Zoom Control */}
            <Stack gap="xs">
              <Group gap="md" className="px-2">
                <ZoomOut className="text-base-content/60 h-4 w-4 flex-shrink-0" />
                <Slider
                  value={zoom}
                  min={1}
                  max={3}
                  step={0.1}
                  onChange={(value) => setZoom(value)}
                  className="flex-1"
                />
                <ZoomIn className="text-base-content/60 h-4 w-4 flex-shrink-0" />
              </Group>

              <Text size="xs" variant="muted" className="text-center">
                Drag to reposition • Use slider to zoom
              </Text>
            </Stack>
          </>
        )}

        {/* Footer Buttons */}
        <Group justify="flex-end" gap="sm">
          <Button variant="default" onClick={handleCancel} disabled={uploading}>
            Cancel
          </Button>
          {selectedImage && (
            <Button onClick={handleUpload} disabled={uploading || !croppedAreaPixels}>
              {uploading ? 'Uploading...' : 'Save Photo'}
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}
