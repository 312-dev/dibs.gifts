import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface FloatingSaveIndicatorProps {
  status: SaveStatus;
  error?: string | null;
  label?: string;
  className?: string;
}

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
        'flex items-center gap-2 rounded-full px-4 py-2.5',
        'bg-background/95 border shadow-lg backdrop-blur-sm',
        'transition-colors transition-shadow duration-300 ease-out',
        'animate-fade-in-up',
        className
      )}
    >
      {status === 'saving' && (
        <>
          <Loader2 className="text-info h-4 w-4 animate-spin" />
          <span className="text-muted-foreground text-sm font-medium">
            Saving {label.toLowerCase()}...
          </span>
        </>
      )}

      {status === 'saved' && (
        <>
          <CheckCircle2 className="text-success h-4 w-4" />
          <span className="text-success text-sm font-medium">{label} saved</span>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="text-destructive h-4 w-4" />
          <span className="text-destructive text-sm font-medium">{error || 'Error saving'}</span>
        </>
      )}
    </div>
  );
}
