'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { X, Clock, ExternalLink } from 'lucide-react';
import { getArticleBySlug } from '@/app/help/_data/articles';
import { getCategoryById } from '@/app/help/_data/categories';
import { Button } from '@/shared/ui/button';

interface HelpOverlayProps {
  articleSlug: string;
  isOpen: boolean;
  onClose: () => void;
}

export const HelpOverlay: React.FC<HelpOverlayProps> = ({
  articleSlug,
  isOpen,
  onClose,
}) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const rafRef = useRef<number | null>(null);

  const article = getArticleBySlug(articleSlug);
  const category = article ? getCategoryById(article.metadata.category) : null;

  // Lock body scroll when overlay is open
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

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Update thumb position for custom scrollbar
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

  // Check for overflow
  const checkOverflow = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;

    const overflow = el.scrollHeight > el.clientHeight;
    setHasOverflow(overflow);

    if (overflow) {
      requestAnimationFrame(updateThumbPosition);
    }
  }, [updateThumbPosition]);

  // Scroll handler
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

    // Reset scroll position when opening
    el.scrollTop = 0;

    // Check overflow after a small delay to ensure content is rendered
    const timeoutId = setTimeout(checkOverflow, 100);

    el.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(checkOverflow);
    resizeObserver.observe(el);

    return () => {
      clearTimeout(timeoutId);
      el.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isOpen, checkOverflow, handleScroll, articleSlug]);

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) {
      onClose();
    }
  };

  // Open help center in new tab
  const handleOpenHelpCenter = () => {
    window.open('/help', '_blank');
    onClose();
  };

  if (!isOpen || !article) return null;

  const { metadata, Content } = article;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 py-8"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-2xl max-h-full bg-base-100 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Custom scrollbar track */}
        {hasOverflow && (
          <div
            ref={trackRef}
            className="absolute right-1 top-16 bottom-20 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <div
              ref={thumbRef}
              className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
              style={{ top: 0 }}
            />
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-base-200 shrink-0">
          <div>
            <p className="text-xs text-primary font-medium uppercase tracking-wide mb-0.5">
              {category?.name || metadata.category}
            </p>
            <h2 className="text-lg font-heading font-semibold text-base-content">
              {metadata.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Close help"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div
          ref={contentRef}
          className="flex-1 overflow-y-auto scrollbar-none px-6 py-4"
        >
          <div className="flex items-center gap-2 text-xs text-base-content/50 mb-4">
            <Clock className="h-3.5 w-3.5" />
            <span>{metadata.readingTime} min read</span>
          </div>

          <article className="help-article">
            <Content />
          </article>
        </div>

        {/* Footer banner */}
        <div className="shrink-0 px-6 py-4 border-t border-base-200 bg-base-200/50">
          <Button
            variant="ghost"
            className="w-full justify-center gap-2 text-primary hover:text-primary"
            onClick={handleOpenHelpCenter}
          >
            <span>I need help with something else</span>
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
