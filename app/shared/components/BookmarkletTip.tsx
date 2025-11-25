'use client';

import { useState, useEffect } from 'react';
import { X, Bookmark } from 'lucide-react';
import Link from 'next/link';

const STORAGE_KEY = 'bookmarklet-tip-dismissed';

interface BookmarkletTipProps {
  variant?: 'banner' | 'inline' | 'compact';
  className?: string;
  show?: boolean; // External control for showing/hiding (to avoid conditional hook issues)
}

export function BookmarkletTip({ variant = 'banner', className = '', show = true }: BookmarkletTipProps) {
  const [isDismissed, setIsDismissed] = useState(true); // Start hidden to avoid flash

  useEffect(() => {
    // Check sessionStorage on client side
    const dismissed = sessionStorage.getItem(STORAGE_KEY);
    setIsDismissed(dismissed === 'true');
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem(STORAGE_KEY, 'true');
    setIsDismissed(true);
  };

  // Don't render if dismissed or if explicitly hidden via show prop
  if (isDismissed || !show) {
    return null;
  }

  if (variant === 'compact') {
    // Compact variant without dismiss button, for use in modal footers
    return (
      <div
        className={`flex items-center gap-1.5 px-2 h-10 bg-primary/5 border border-primary/20 rounded-lg ${className}`}
      >
        <Bookmark className="w-3 h-3 text-primary shrink-0" />
        <p className="text-xs text-base-content/80 whitespace-nowrap">
          Try our{' '}
          <Link href="/bookmarklet" className="link link-primary">
            bookmarklet
          </Link>
        </p>
      </div>
    );
  }

  if (variant === 'inline') {
    return (
      <div
        className={`flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-lg text-sm ${className}`}
      >
        <Bookmark className="w-4 h-4 text-primary shrink-0" />
        <p className="flex-1 text-base-content/80">
          <span className="font-medium">Tip:</span> Add items faster with our{' '}
          <Link href="/bookmarklet" className="link link-primary">
            browser bookmarklet
          </Link>
          !
        </p>
        <button
          onClick={handleDismiss}
          className="btn btn-ghost btn-xs btn-circle"
          aria-label="Dismiss tip"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // Banner variant (default) - full width banner, flush to nav with bottom margin
  // Uses -mt-8 to counter AppLayout's py-8 padding
  return (
    <div className={`bg-secondary/10 border-b border-secondary/20 -mt-8 mb-6 ${className}`}>
      <div className="mx-auto max-w-4xl px-4 py-3 flex items-center gap-3">
        <Bookmark className="w-5 h-5 text-secondary shrink-0" />
        <p className="flex-1 text-sm">
          <span className="font-medium">Pro tip:</span> Add items from any website instantly using our browser
          bookmarklet. <Link href="/bookmarklet" className="link link-secondary font-medium">Set it up</Link>
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDismiss}
            className="btn btn-ghost btn-sm btn-circle"
            aria-label="Dismiss tip"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
