'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

/**
 * Custom hook for implementing an ever-present primary scrollbar in modals.
 * Provides refs and state for creating a custom scrollbar that matches the app's design.
 *
 * @param isOpen - Whether the modal is currently open
 * @returns Object containing refs for content, thumb, and track elements, plus hasOverflow state
 *
 * @example
 * ```tsx
 * const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
 *
 * return (
 *   <div className="modal-box relative overflow-hidden p-0">
 *     {hasOverflow && (
 *       <div ref={trackRef} className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none">
 *         <div ref={thumbRef} className="absolute right-0 w-2 rounded-full bg-primary will-change-transform" style={{ top: 0 }} />
 *       </div>
 *     )}
 *     <div ref={contentRef} className="overflow-y-auto max-h-[80vh] p-6 scrollbar-none">
 *       {children}
 *     </div>
 *   </div>
 * );
 * ```
 */
export function useModalScrollbar(isOpen: boolean) {
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const rafRef = useRef<number | null>(null);

  const updateThumbPosition = useCallback(() => {
    const el = contentRef.current;
    const thumb = thumbRef.current;
    const track = trackRef.current;
    if (!el || !thumb || !track) return;

    const trackHeight = track.clientHeight;
    const thumbHeight = Math.max((el.clientHeight / el.scrollHeight) * trackHeight, 30);
    const scrollableHeight = el.scrollHeight - el.clientHeight;
    const scrollProgress = scrollableHeight > 0 ? el.scrollTop / scrollableHeight : 0;
    const thumbTop = scrollProgress * (trackHeight - thumbHeight);

    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${thumbTop}px)`;
  }, []);

  const checkOverflow = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;

    const overflow = el.scrollHeight > el.clientHeight;
    setHasOverflow(overflow);

    if (overflow) {
      requestAnimationFrame(updateThumbPosition);
    }
  }, [updateThumbPosition]);

  const handleScroll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(updateThumbPosition);
  }, [updateThumbPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const el = contentRef.current;
    if (!el) return;

    checkOverflow();
    el.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(checkOverflow);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isOpen, checkOverflow, handleScroll]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return { contentRef, thumbRef, trackRef, hasOverflow };
}
