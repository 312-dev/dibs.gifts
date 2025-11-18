"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Button, Slider, Stack, Text } from '@/shared/ui';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface BannerInlineEditorProps {
  bannerUrl: string;
  currentPosition: number; // 0-100 (Y offset percentage)
  currentHeight?: number; // Height percentage (100-130)
  onSave: (newPosition: number, newHeight: number) => Promise<void>;
  onCancel: () => void;
  height?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BannerInlineEditor({
  bannerUrl,
  currentPosition,
  currentHeight = 100,
  onSave,
  onCancel,
  height = 'md',
  className,
}: BannerInlineEditorProps) {
  const [yPosition, setYPosition] = useState(currentPosition);
  const [zoom, setZoom] = useState(1);
  const [bannerHeightPercent, setBannerHeightPercent] = useState(currentHeight);
  const [isDragging, setIsDragging] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const baseHeightPx = {
    sm: 192, // 12rem = 192px
    md: typeof window !== 'undefined' && window.innerWidth >= 768 ? 256 : 192,
    lg: typeof window !== 'undefined' && window.innerWidth >= 768 ? 320 : 256,
  };

  const actualHeight = (baseHeightPx[height] * bannerHeightPercent) / 100;

  // Handle mouse/touch dragging to reposition banner
  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragMove = useCallback(
    (clientY: number) => {
      if (!isDragging || !containerRef.current || !imageRef.current) return;

      const containerRect = containerRef.current.getBoundingClientRect();
      const imageRect = imageRef.current.getBoundingClientRect();

      // Calculate the relative Y position within the container
      const relativeY = clientY - containerRect.top;
      const containerHeight = containerRect.height;

      // Calculate what percentage of the image should be visible at the top
      // When dragging down, show more of the top of the image (lower Y%)
      // When dragging up, show more of the bottom of the image (higher Y%)
      const imageHeight = imageRect.height / zoom;
      const maxOffset = imageHeight - containerHeight;

      if (maxOffset <= 0) {
        // Image fits entirely, keep centered
        setYPosition(50);
        return;
      }

      // Convert mouse position to image offset percentage
      // relativeY ranges from 0 (top) to containerHeight (bottom)
      const offsetPercentage = (relativeY / containerHeight) * 100;
      const clampedY = Math.max(0, Math.min(100, offsetPercentage));

      setYPosition(clampedY);
    },
    [isDragging, zoom]
  );

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Mouse event handlers
  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging) {
        handleDragMove(e.clientY);
      }
    },
    [isDragging, handleDragMove]
  );

  const handleMouseUp = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  // Touch event handlers
  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (isDragging && e.touches.length > 0) {
        handleDragMove(e.touches[0].clientY);
      }
    },
    [isDragging, handleDragMove]
  );

  const handleTouchEnd = useCallback(() => {
    handleDragEnd();
  }, [handleDragEnd]);

  // Add global event listeners for drag
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleTouchMove);
      document.addEventListener('touchend', handleTouchEnd);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleTouchEnd);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove, handleTouchEnd]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await onSave(yPosition, bannerHeightPercent);
    } finally {
      setIsSaving(false);
    }
  }, [yPosition, bannerHeightPercent, onSave]);

  return (
    <div className={cn('w-full space-y-4', className)}>
      {/* Banner preview with drag functionality */}
      <div
        ref={containerRef}
        className={cn(
          'relative w-full overflow-hidden rounded-b-xl md:rounded-b-2xl cursor-move select-none',
          isDragging && 'cursor-grabbing'
        )}
        style={{ height: `${actualHeight}px` }}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
      >
        <img
          ref={imageRef}
          src={bannerUrl}
          alt="Banner"
          className="h-full w-full object-cover pointer-events-none"
          draggable={false}
          style={{
            objectPosition: `50% ${yPosition}%`,
            transform: `scale(${zoom})`,
            transformOrigin: 'center',
          }}
        />

        {/* Overlay with instructions */}
        <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px] flex items-center justify-center pointer-events-none">
          <div className="bg-black/60 text-white px-4 py-2 rounded-lg text-sm font-medium">
            {isDragging ? 'Repositioning...' : 'Drag to reposition'}
          </div>
        </div>

        {/* Grid overlay for better alignment */}
        <div className="absolute inset-0 pointer-events-none border border-dashed border-white/20" />
      </div>

      {/* Settings panel */}
      <div className="bg-card border border-border rounded-lg p-4 md:p-6 space-y-6">
        {/* Zoom control */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Text size="sm" weight="medium" className="text-foreground">
              Zoom
            </Text>
            <Text size="xs" className="text-muted-foreground">
              {zoom.toFixed(1)}x
            </Text>
          </div>
          <Slider
            value={zoom}
            onChange={setZoom}
            min={1}
            max={2}
            step={0.1}
            label={(value) => `${value.toFixed(1)}x`}
            classNames={{
              root: 'w-full',
              label: 'text-xs',
            }}
          />
          <Text size="xs" className="text-muted-foreground leading-relaxed">
            Zoom to focus on specific parts (does not affect saved banner)
          </Text>
        </div>

        {/* Banner height control */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Text size="sm" weight="medium" className="text-foreground">
              Banner Height
            </Text>
            <Text size="xs" className="text-muted-foreground">
              {bannerHeightPercent}%
            </Text>
          </div>
          <Slider
            value={bannerHeightPercent}
            onChange={setBannerHeightPercent}
            min={100}
            max={130}
            step={1}
            label={(value) => `${value}%`}
            marks={[
              { value: 100, label: '100%' },
              { value: 115, label: '115%' },
              { value: 130, label: '130%' },
            ]}
            classNames={{
              root: 'w-full',
              label: 'text-xs',
              markLabel: 'text-xs mt-1',
            }}
          />
          <Text size="xs" className="text-muted-foreground leading-relaxed">
            Adjust banner height (affects all viewers)
          </Text>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-border">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isSaving}
            leftIcon={<X className="h-4 w-4" />}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            loading={isSaving}
            className="bg-primary text-primary-foreground hover:bg-primary/90 w-full sm:w-auto"
            leftIcon={!isSaving ? <Check className="h-4 w-4" /> : undefined}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
