'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { HelpCircle } from 'lucide-react';
import { Tooltip } from '@/shared/ui';
import { HelpOverlay } from './HelpOverlay';
import { getContextualArticleSlug } from '@/app/help/_data/contextual-help';

const SNAP_BACK_DELAY = 10000;
const BUTTON_SIZE = 48;
const EDGE_PADDING = 16;

interface DraggableHelpButtonProps {
  pathname: string;
}

const DraggableHelpButton: React.FC<DraggableHelpButtonProps> = ({ pathname }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, pointerX: 0, pointerY: 0 });
  const snapBackTimerRef = useRef<NodeJS.Timeout | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Get contextual article slug for current route
  const contextualArticleSlug = getContextualArticleSlug(pathname);

  const defaultPosition = { x: 0, y: 0 };

  const clearSnapBackTimer = useCallback(() => {
    if (snapBackTimerRef.current) {
      clearTimeout(snapBackTimerRef.current);
      snapBackTimerRef.current = null;
    }
  }, []);

  const startSnapBackTimer = useCallback(() => {
    clearSnapBackTimer();
    snapBackTimerRef.current = setTimeout(() => {
      setPosition(defaultPosition);
      setHasMoved(false);
    }, SNAP_BACK_DELAY);
  }, [clearSnapBackTimer]);

  const getConstrainedY = useCallback((y: number) => {
    const maxY = window.innerHeight - BUTTON_SIZE - EDGE_PADDING;
    const minY = -(maxY - EDGE_PADDING);
    return Math.max(minY, Math.min(0, y));
  }, []);

  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    clearSnapBackTimer();
    setIsDragging(true);
    dragStartRef.current = {
      x: position.x,
      y: position.y,
      pointerX: clientX,
      pointerY: clientY,
    };
  }, [position, clearSnapBackTimer]);

  const handleDragMove = useCallback((clientY: number) => {
    if (!isDragging) return;

    const deltaY = clientY - dragStartRef.current.pointerY;
    const newY = getConstrainedY(dragStartRef.current.y + deltaY);

    if (Math.abs(deltaY) > 5) {
      setHasMoved(true);
    }

    setPosition({ x: 0, y: newY });
  }, [isDragging, getConstrainedY]);

  const handleDragEnd = useCallback(() => {
    if (!isDragging) return;
    setIsDragging(false);

    if (position.y !== 0) {
      startSnapBackTimer();
    }
  }, [isDragging, position.y, startSnapBackTimer]);

  // Mouse events
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    handleDragStart(e.clientX, e.clientY);
  }, [handleDragStart]);

  // Touch events
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleDragStart(touch.clientX, touch.clientY);
  }, [handleDragStart]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    handleDragMove(touch.clientY);
  }, [handleDragMove]);

  // Global mouse move/up handlers
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      handleDragMove(e.clientY);
    };

    const handleMouseUp = () => {
      handleDragEnd();
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => clearSnapBackTimer();
  }, [clearSnapBackTimer]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    if (hasMoved) {
      e.preventDefault();
      setHasMoved(false);
      return;
    }

    // If we have contextual help, show overlay; otherwise open help center in new tab
    if (contextualArticleSlug) {
      setIsOverlayOpen(true);
    } else {
      window.open('/help', '_blank');
    }
  }, [hasMoved, contextualArticleSlug]);

  const handleCloseOverlay = useCallback(() => {
    setIsOverlayOpen(false);
  }, []);

  return (
    <>
      <div
        className="fixed bottom-4 right-4 z-50"
        style={{
          transform: `translateY(${position.y}px)`,
          transition: isDragging ? 'none' : 'transform 300ms ease-out',
        }}
      >
        <Tooltip label="Get Help" position="left">
          <button
            ref={buttonRef}
            type="button"
            className={`btn btn-circle btn-primary shadow-lg touch-none select-none ${isDragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
            aria-label="Help & Support"
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleDragEnd}
            onClick={handleClick}
          >
            <HelpCircle className="w-5 h-5 pointer-events-none" />
          </button>
        </Tooltip>
      </div>

      {contextualArticleSlug && (
        <HelpOverlay
          articleSlug={contextualArticleSlug}
          isOpen={isOverlayOpen}
          onClose={handleCloseOverlay}
        />
      )}
    </>
  );
};

export const Footer = () => {
  const currentYear = new Date().getFullYear();
  const pathname = usePathname();
  const isHelpPage = pathname?.startsWith('/help');

  return (
    <footer className="border-t border-base-200 bg-base-100 py-6 mt-12 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center gap-3 text-center">
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-base-content/60">
            <a href="/help" className="hover:underline hover:text-base-content">
              Help Center
            </a>
            <span>·</span>
            <a href="/help/contact" className="hover:underline hover:text-base-content">
              Contact Us
            </a>
          </div>
          <p className="text-sm text-base-content/60">
            &copy; {currentYear} dib.gifts. All rights reserved. <span className="text-base-content/50">Happy gifting!</span>
          </p>
          <p className="text-xs text-base-content/40">
            A collaborative wishlist application for families and friends
          </p>
        </div>
      </div>

      {!isHelpPage && pathname && <DraggableHelpButton pathname={pathname} />}
    </footer>
  );
};
