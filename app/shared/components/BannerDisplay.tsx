"use client";

import React, { useState, useEffect } from 'react';
import { ActionIcon, Tooltip, Menu, Button } from '@/shared/ui';
import { Edit3, ImagePlus, Move, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface BannerDisplayProps {
  bannerUrl?: string;
  bannerPosition?: {
    x?: number;
    y: number;
    zoom?: number;
    cropArea?: { x: number; y: number; width: number; height: number };
  };
  bannerHeightPercent?: number; // 100-130
  fallbackGradient?: { start: string; end: string };
  canEdit?: boolean;
  onEditClick?: () => void;
  onChangeBanner?: () => void;
  onRepositionBanner?: () => void;
  onRemoveBanner?: () => void;
  height?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Base heights in pixels for each size variant
const BASE_HEIGHTS = {
  sm: { mobile: 192, desktop: 192 },  // 12rem
  md: { mobile: 192, desktop: 256 },  // 12rem mobile, 16rem desktop
  lg: { mobile: 256, desktop: 320 },  // 16rem mobile, 20rem desktop
};

export const BannerDisplay = React.memo(function BannerDisplay({
  bannerUrl,
  bannerPosition,
  bannerHeightPercent = 100,
  fallbackGradient,
  canEdit = false,
  onEditClick,
  onChangeBanner,
  onRepositionBanner,
  onRemoveBanner,
  height = 'md',
  className,
}: BannerDisplayProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [menuOpened, setMenuOpened] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Track when component is mounted to safely access window
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Calculate height - use mobile height during SSR, check window after mount
  const isDesktop = isMounted && typeof window !== 'undefined' && window.innerWidth >= 768;
  const baseHeight = isDesktop ? BASE_HEIGHTS[height].desktop : BASE_HEIGHTS[height].mobile;

  // Ensure bannerHeightPercent has a valid value (default to 100 if undefined/null/0)
  const effectiveHeightPercent = bannerHeightPercent || 100;
  const actualHeight = (baseHeight * effectiveHeightPercent) / 100;

  const xPosition = bannerPosition?.x ?? 50;
  const yPosition = bannerPosition?.y ?? 50;
  const cropArea = bannerPosition?.cropArea;
  const zoom = bannerPosition?.zoom ?? 1;

  const [style, setStyle] = useState<React.CSSProperties>({
    objectPosition: `${xPosition}% ${yPosition}%`,
    ...(zoom > 1 ? { transform: `scale(${zoom})` } : {}),
  });

  useEffect(() => {
    const supportsObjectViewBox = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('object-view-box', 'inset(0%)');
    
    if (cropArea && supportsObjectViewBox) {
      setStyle({
        objectViewBox: `inset(${cropArea.y}% ${100 - cropArea.x - cropArea.width}% ${100 - cropArea.y - cropArea.height}% ${cropArea.x}%)`,
      } as React.CSSProperties);
    } else {
      setStyle({
        objectPosition: `${xPosition}% ${yPosition}%`,
        ...(zoom > 1 ? { transform: `scale(${zoom})` } : {}),
      });
    }
  }, [cropArea, xPosition, yPosition, zoom]);

  // If no custom handlers provided, fall back to onEditClick
  const hasCustomHandlers = onChangeBanner || onRepositionBanner || onRemoveBanner;

  return (
    <div
      className={cn(
        'relative w-full',
        menuOpened && 'z-20',
        className
      )}
      style={{ height: `${actualHeight}px` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image container with overflow-hidden to clip the banner */}
      <div className="absolute inset-0 overflow-hidden">
        {bannerUrl ? (
          <>
            <img
              src={bannerUrl}
              alt="Banner"
              className="h-full w-full object-cover transition-transform duration-300"
              style={style}
            />
            {/* Dark mode dimming overlay */}
            <div className="absolute inset-0 bg-black/0 dark:bg-black/40 pointer-events-none" />
          </>
        ) : (
          <div
            className="relative h-full w-full bg-primary/20"
          />
        )}
      </div>

      {/* Edit menu overlay */}
      {canEdit && (
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm transition-opacity duration-200',
            isHovered || menuOpened ? 'opacity-100' : 'opacity-0 pointer-events-none'
          )}
        >
          {hasCustomHandlers && bannerUrl ? (
            <Menu
              position="bottom"
            >
              <Menu.Target>
                <Button
                  variant="default"
                  size="default"
                  leftIcon={<Edit3 className="h-4 w-4" />}
                  className="shadow-lg pointer-events-auto"
                  onFocus={() => setMenuOpened(true)}
                  onBlur={() => setTimeout(() => setMenuOpened(false), 150)}
                >
                  Edit Banner
                </Button>
              </Menu.Target>

              <Menu.Dropdown>
                {onChangeBanner && (
                  <Menu.Item
                    leftSection={<ImagePlus className="h-4 w-4" />}
                    onClick={() => {
                      setMenuOpened(false);
                      onChangeBanner();
                    }}
                  >
                    Change Banner
                  </Menu.Item>
                )}
                {onRepositionBanner && (
                  <Menu.Item
                    leftSection={<Move className="h-4 w-4" />}
                    onClick={() => {
                      setMenuOpened(false);
                      onRepositionBanner();
                    }}
                  >
                    Reposition Banner
                  </Menu.Item>
                )}
                {onRemoveBanner && (
                  <Menu.Item
                    leftSection={<Trash2 className="h-4 w-4" />}
                    color="red"
                    onClick={() => {
                      setMenuOpened(false);
                      onRemoveBanner();
                    }}
                  >
                    Remove Banner
                  </Menu.Item>
                )}
              </Menu.Dropdown>
            </Menu>
          ) : (
            <Button
              variant="default"
              size="default"
              leftIcon={<Edit3 className="h-4 w-4" />}
              className="shadow-lg pointer-events-auto"
              onClick={onEditClick}
            >
              {bannerUrl ? 'Edit Banner' : 'Add Banner'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
});
