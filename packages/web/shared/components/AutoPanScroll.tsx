'use client';

import { useRef, useEffect, useState } from 'react';
import { cn } from '@/lib/utils/cn';

interface AutoPanScrollProps {
  children: React.ReactNode;
  className?: string;
}

export function AutoPanScroll({
  children,
  className,
}: AutoPanScrollProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const leftVignetteRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [panDistance, setPanDistance] = useState(0);
  const resumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate the exact pan distance needed to show the last badge
  const calculatePanDistance = () => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const containerWidth = container.clientWidth;
    const contentWidth = content.scrollWidth;

    // The distance to pan is how much the content overflows the container
    const overflow = contentWidth - containerWidth;

    if (overflow > 0) {
      // Convert to negative pixels (we translate left)
      setPanDistance(-overflow);
    } else {
      setPanDistance(0);
    }
  };

  // Update vignette visibility based on scroll position
  const updateVignette = () => {
    const container = containerRef.current;
    const vignette = leftVignetteRef.current;
    if (!container || !vignette) return;

    if (container.scrollLeft > 5) {
      vignette.classList.add('visible');
    } else {
      vignette.classList.remove('visible');
    }
  };

  const handleInteractionStart = () => {
    setIsPaused(true);
    if (resumeTimeoutRef.current) {
      clearTimeout(resumeTimeoutRef.current);
    }
  };

  const handleInteractionEnd = () => {
    resumeTimeoutRef.current = setTimeout(() => {
      // Reset scroll to start before resuming animation
      if (containerRef.current) {
        containerRef.current.scrollLeft = 0;
      }
      setIsPaused(false);
    }, 2000);
  };

  const handleScroll = () => {
    updateVignette();
  };

  useEffect(() => {
    calculatePanDistance();

    // Recalculate on resize
    const handleResize = () => calculatePanDistance();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resumeTimeoutRef.current) {
        clearTimeout(resumeTimeoutRef.current);
      }
    };
  }, [children]);

  return (
    <div className="relative">
      {/* Left vignette - only visible when scrolled */}
      <div
        ref={leftVignetteRef}
        className="pointer-events-none absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-base-200 to-transparent z-10 vignette-left-dynamic"
      />
      {/* Right vignette - always visible */}
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-base-200 to-transparent z-10" />

      <div
        ref={containerRef}
        className={cn('overflow-x-auto scrollbar-hide', className)}
        onTouchStart={handleInteractionStart}
        onTouchEnd={handleInteractionEnd}
        onMouseEnter={handleInteractionStart}
        onMouseLeave={handleInteractionEnd}
        onScroll={handleScroll}
      >
        <div
          ref={contentRef}
          className={cn(
            'flex items-center gap-1.5 w-max',
            !isPaused && panDistance !== 0 && 'animate-badge-pan'
          )}
          style={{ '--pan-distance': `${panDistance}px` } as React.CSSProperties}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
