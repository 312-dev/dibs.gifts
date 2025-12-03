'use client';

import { Pin } from 'lucide-react';
import { usePinnedPages } from '@/lib/hooks/usePinnedPages';
import { cn } from '@/lib/utils/cn';
import { Tooltip } from '@/shared/ui';

interface PagePinButtonProps {
  path: string;
  title: string;
  className?: string;
}

/**
 * A muted pin button to be placed in page headers.
 * Shows filled pin when pinned, outline when not pinned.
 */
export function PagePinButton({ path, title, className }: PagePinButtonProps) {
  const { isPinned, togglePin, canPinMore, isLoaded } = usePinnedPages();

  if (!isLoaded) {
    return null;
  }

  const pinned = isPinned(path);
  const canPin = canPinMore || pinned;

  const getTooltipLabel = () => {
    if (pinned) return 'Unpin from dashboard';
    if (!canPinMore) return 'Max pins reached';
    return 'Pin to dashboard';
  };

  return (
    <Tooltip label={getTooltipLabel()} position="bottom">
      <button
        onClick={() => {
          if (canPin) {
            togglePin(path, title);
          }
        }}
        className={cn(
          'inline-flex items-center justify-center p-1 rounded transition-colors shrink-0',
          pinned
            ? 'text-base-content/50 hover:text-base-content'
            : 'text-base-content/20 hover:text-base-content/50',
          !canPin && !pinned && 'opacity-50 cursor-not-allowed',
          className
        )}
        aria-label={pinned ? `Unpin ${title} from dashboard` : `Pin ${title} to dashboard`}
        disabled={!canPin}
      >
        <Pin
          className={cn(
            'h-3.5 w-3.5',
            pinned && 'fill-current'
          )}
        />
      </button>
    </Tooltip>
  );
}
