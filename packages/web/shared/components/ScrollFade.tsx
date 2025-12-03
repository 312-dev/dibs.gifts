'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { cn } from '@/lib/utils/cn';

interface ScrollFadeProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
  fadeColor?: string;
  fadeWidth?: string;
}

export function ScrollFade({
  children,
  className,
  wrapperClassName,
  fadeColor = 'from-base-100',
  fadeWidth = 'w-8',
}: ScrollFadeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const { scrollLeft, scrollWidth, clientWidth } = container;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    checkScroll();

    container.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);

    // Check after a short delay to account for content rendering
    const timeout = setTimeout(checkScroll, 100);

    return () => {
      container.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      clearTimeout(timeout);
    };
  }, [checkScroll, children]);

  return (
    <div className={cn('relative overflow-y-visible', wrapperClassName)}>
      {/* Left fade */}
      <div
        className={cn(
          'pointer-events-none absolute left-0 top-0 bottom-0 z-10 bg-gradient-to-r to-transparent transition-opacity duration-200',
          fadeWidth,
          fadeColor,
          canScrollLeft ? 'opacity-100' : 'opacity-0'
        )}
      />
      {/* Right fade */}
      <div
        className={cn(
          'pointer-events-none absolute right-0 top-0 bottom-0 z-10 bg-gradient-to-l to-transparent transition-opacity duration-200',
          fadeWidth,
          fadeColor,
          canScrollRight ? 'opacity-100' : 'opacity-0'
        )}
      />

      <div
        ref={containerRef}
        className={cn('overflow-x-auto overflow-y-visible scrollbar-hide', className)}
      >
        {children}
      </div>
    </div>
  );
}
