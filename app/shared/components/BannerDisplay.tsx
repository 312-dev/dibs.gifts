"use client";

import React, { useState } from 'react';
import { ActionIcon, Tooltip, Menu, Button } from '@/shared/ui';
import { Edit3, ImagePlus, Move, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface BannerDisplayProps {
  bannerUrl?: string;
  bannerPosition?: { y: number };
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

  const baseHeightPx = {
    sm: 192, // 12rem = 192px
    md: window.innerWidth >= 768 ? 256 : 192, // 16rem on md+, 12rem on mobile
    lg: window.innerWidth >= 768 ? 320 : 256, // 20rem on md+, 16rem on mobile
  };

  const actualHeight = (baseHeightPx[height] * bannerHeightPercent) / 100;

  const yPosition = bannerPosition?.y ?? 50;

  // If no custom handlers provided, fall back to onEditClick
  const hasCustomHandlers = onChangeBanner || onRepositionBanner || onRemoveBanner;

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-b-xl md:rounded-b-2xl',
        className
      )}
      style={{ height: `${actualHeight}px` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {bannerUrl ? (
        <img
          src={bannerUrl}
          alt="Banner"
          className="h-full w-full object-cover"
          style={{
            objectPosition: `50% ${yPosition}%`,
          }}
        />
      ) : (
        <div
          className="relative h-full w-full bg-primary/20"
        />
      )}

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
              opened={menuOpened}
              onChange={setMenuOpened}
              position="bottom"
              withArrow
              shadow="md"
              withinPortal
              zIndex={300}
            >
              <Menu.Target>
                <Button
                  variant="default"
                  size="default"
                  leftSection={<Edit3 className="h-4 w-4" />}
                  className="shadow-lg pointer-events-auto"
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
              leftSection={<Edit3 className="h-4 w-4" />}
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
