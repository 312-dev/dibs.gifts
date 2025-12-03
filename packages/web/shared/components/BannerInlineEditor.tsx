"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/shared/ui';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import Cropper, { Area, Point } from 'react-easy-crop';

interface BannerInlineEditorProps {
  bannerUrl: string;
  currentPosition: number; // 0-100 (Y offset percentage) - Legacy
  currentXPosition?: number; // 0-100 (X offset percentage) - Legacy
  currentZoom?: number;
  currentHeight?: number; // Height percentage (100-130)
  cropArea?: { x: number; y: number; width: number; height: number };
  onSave: (newYPosition: number, newHeight: number, newXPosition?: number, newZoom?: number, newCropArea?: Area) => Promise<void>;
  onCancel: () => void;
  height?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BannerInlineEditor({
  bannerUrl,
  currentPosition,
  currentXPosition = 50,
  currentZoom = 1,
  currentHeight = 100,
  cropArea,
  onSave,
  onCancel,
  height = 'md',
  className,
}: BannerInlineEditorProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(currentZoom);
  const [croppedAreaPercentages, setCroppedAreaPercentages] = useState<Area | null>(cropArea || null);
  const croppedAreaPercentagesRef = useRef<Area | null>(cropArea || null);
  const [isSaving, setIsSaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [containerDimensions, setContainerDimensions] = useState<{ width: number; height: number } | null>(null);

  // Track mount state to safely access window
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Calculate dimensions only on client side
  const isDesktop = isMounted && typeof window !== 'undefined' && window.innerWidth >= 768;
  const baseHeightPx = {
    sm: 192, // 12rem = 192px
    md: isDesktop ? 256 : 192,
    lg: isDesktop ? 320 : 256,
  };

  // Ensure we have a valid height percentage (default to 100 if undefined/null/0)
  const effectiveHeightPercent = currentHeight || 100;
  // Ensure we always have a valid height (minimum 192px for sm)
  const calculatedHeight = (baseHeightPx[height] * effectiveHeightPercent) / 100;
  const actualHeight = Math.max(calculatedHeight, 192);

  // Measure container dimensions after mount
  useEffect(() => {
    if (!isMounted) return;

    // Use requestAnimationFrame to ensure the container has been laid out
    const measureContainer = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setContainerDimensions({ width: rect.width, height: rect.height });
        }
      }
    };

    // Measure on next frame to ensure layout is complete
    requestAnimationFrame(measureContainer);

    const handleResize = () => {
      measureContainer();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMounted, actualHeight]);

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPercentages(croppedArea);
    croppedAreaPercentagesRef.current = croppedArea;
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      // Calculate legacy x/y percentages from crop area center for backward compatibility
      let newY = currentPosition;
      let newX = currentXPosition;
      const currentCrop = croppedAreaPercentagesRef.current;

      if (currentCrop) {
        newX = currentCrop.x + currentCrop.width / 2;
        newY = currentCrop.y + currentCrop.height / 2;
      }

      await onSave(newY, currentHeight, newX, zoom, currentCrop ?? undefined);
    } finally {
      setIsSaving(false);
    }
  }, [currentHeight, zoom, onSave, currentPosition, currentXPosition]);

  // Use Tailwind classes as fallback for SSR, then use computed height after mount
  const heightClasses = {
    sm: 'h-48',
    md: 'h-48 md:h-64',
    lg: 'h-64 md:h-80',
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Banner preview with drag functionality */}
      <div
        ref={containerRef}
        className={cn('relative w-full overflow-hidden', !isMounted && heightClasses[height])}
        style={isMounted ? { height: `${actualHeight}px` } : undefined}
      >
        {containerDimensions ? (
          <Cropper
            image={bannerUrl}
            crop={crop}
            zoom={zoom}
            aspect={containerDimensions.width / containerDimensions.height}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            initialCroppedAreaPercentages={cropArea}
            showGrid={true}
            objectFit="cover"
            minZoom={1}
            maxZoom={3}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-base-200">
            <span className="loading loading-spinner loading-lg text-primary" />
          </div>
        )}

        {/* Only show controls when cropper is ready */}
        {containerDimensions && (
          <>
            {/* Overlay with instructions */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-lg text-sm font-medium pointer-events-none z-10">
              Drag to reposition, scroll to zoom
            </div>

            {/* Save/Cancel buttons in top right */}
            <div className="absolute top-4 right-4 flex gap-2 pointer-events-auto z-10">
              <Button
                variant="ghost"
                size="sm"
                onClick={onCancel}
                disabled={isSaving}
                leftIcon={<X className="h-4 w-4" />}
                className="bg-black/60 hover:bg-black/70 text-white border-0"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                loading={isSaving}
                className="bg-black/60 hover:bg-black/70 text-white border-0"
                leftIcon={!isSaving ? <Check className="h-4 w-4" /> : undefined}
              >
                Save
              </Button>
            </div>

            {/* Zoom slider at bottom center */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto z-20 w-full max-w-md px-4">
              <div className="bg-black/60 rounded-full px-6 py-3 flex items-center gap-4">
                <span className="text-white text-xs font-medium select-none">Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-white/30 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:cursor-pointer"
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
