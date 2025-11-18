"use client";

import React, { useState, useCallback } from 'react';
import { Modal, Button, Stack, Text, Slider } from '@/shared/ui';
import Cropper, { Area } from 'react-easy-crop';

interface BannerRepositionOverlayProps {
  open: boolean;
  bannerUrl: string;
  currentPosition: number; // 0-100 (Y offset percentage)
  currentHeight?: number; // Height percentage (100-130)
  onSave: (newPosition: number, newHeight: number) => Promise<void>;
  onCancel: () => void;
}

export function BannerRepositionOverlay({
  open,
  bannerUrl,
  currentPosition,
  currentHeight = 100,
  onSave,
  onCancel,
}: BannerRepositionOverlayProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [height, setHeight] = useState(currentHeight);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Convert percentage to pixel position for react-easy-crop
  // The currentPosition (0-100) represents the Y offset percentage
  // We need to convert this to a crop position
  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleSave = useCallback(async () => {
    if (!croppedAreaPixels) return;

    setIsSaving(true);
    try {
      // Calculate the Y position percentage from the crop area
      // The Y value represents how far down the image the visible area starts
      // We'll use the center of the crop area as the position
      const yPercentage = ((croppedAreaPixels.y + croppedAreaPixels.height / 2) / croppedAreaPixels.height) * 100;
      const clampedY = Math.max(0, Math.min(100, yPercentage));

      await onSave(clampedY, height);
    } finally {
      setIsSaving(false);
    }
  }, [croppedAreaPixels, height, onSave]);

  return (
    <Modal
      opened={open}
      onClose={onCancel}
      title="Reposition Banner"
      size="xl"
      centered
    >
      <Stack gap="md">
        <Text size="sm" className="text-muted-foreground">
          Drag the banner vertically to adjust the visible area.
        </Text>

        <div className="relative h-64 w-full overflow-hidden rounded-lg bg-muted">
          <Cropper
            image={bannerUrl}
            crop={crop}
            zoom={zoom}
            aspect={3} // 3:1 aspect ratio for banners
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            cropShape="rect"
            showGrid={true}
            objectFit="horizontal-cover"
          />
        </div>

        <div className="space-y-2">
          <Text size="sm" weight="medium">
            Zoom
          </Text>
          <Slider
            value={zoom}
            onChange={setZoom}
            min={1}
            max={3}
            step={0.1}
            label={(value) => `${value.toFixed(1)}x`}
            className="w-full"
          />
        </div>

        <div className="space-y-2">
          <Text size="sm" weight="medium">
            Banner Height
          </Text>
          <Slider
            value={height}
            onChange={setHeight}
            min={100}
            max={130}
            step={1}
            label={(value) => `${value}%`}
            marks={[
              { value: 100, label: '100%' },
              { value: 115, label: '115%' },
              { value: 130, label: '130%' },
            ]}
            className="w-full"
          />
          <Text size="xs" className="text-muted-foreground">
            Adjust the banner height (affects all viewers)
          </Text>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            loading={isSaving}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Save Position
          </Button>
        </div>
      </Stack>
    </Modal>
  );
}
