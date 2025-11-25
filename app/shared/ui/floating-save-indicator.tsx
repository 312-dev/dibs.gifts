import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface FloatingSaveIndicatorProps {
  status: SaveStatus;
  error?: string | null;
  label?: string;
  className?: string;
}

/**
 * FloatingSaveIndicator - Shows auto-save status
 *
 * Color scheme matches the corner toast notifications:
 * - Saving: info colors (blue)
 * - Saved: success colors (green) - oklch(85% 0.12 145) bg
 * - Error: error colors (red)
 */
export function FloatingSaveIndicator({
  status,
  error,
  label = 'Changes',
  className,
}: FloatingSaveIndicatorProps) {
  if (status === 'idle') return null;

  return (
    <div
      className={cn(
        'fixed right-6 bottom-6 z-50',
        'flex items-center gap-2 rounded-xl px-4 py-2.5',
        'shadow-[0_10px_40px_rgba(0,0,0,0.15),0_4px_12px_rgba(0,0,0,0.1)]',
        'transition-colors transition-shadow duration-300 ease-out',
        'animate-fade-in-up',
        // Status-specific backgrounds matching toast colors
        status === 'saving' && 'bg-base-300 text-base-content',
        status === 'saved' && 'bg-[oklch(85%_0.12_145)] text-[oklch(30%_0.12_145)]',
        status === 'error' && 'bg-error text-error-content',
        className
      )}
    >
      {status === 'saving' && (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm font-medium">
            Saving {label.toLowerCase()}...
          </span>
        </>
      )}

      {status === 'saved' && (
        <>
          <CheckCircle2 className="h-4 w-4" />
          <span className="text-sm font-medium">{label} saved</span>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="h-4 w-4" />
          <span className="text-sm font-medium">{error || 'Error saving'}</span>
        </>
      )}
    </div>
  );
}
