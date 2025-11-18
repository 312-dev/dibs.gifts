import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface SaveIndicatorProps {
  status: SaveStatus;
  error?: string | null;
  className?: string;
}

export function SaveIndicator({ status, error, className }: SaveIndicatorProps) {
  if (status === 'idle') return null;

  return (
    <div
      className={cn(
        'animate-fade-in flex items-center gap-2 text-sm transition-colors duration-200',
        className
      )}
    >
      {status === 'saving' && (
        <>
          <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />
          <span className="text-muted-foreground">Saving...</span>
        </>
      )}

      {status === 'saved' && (
        <>
          <CheckCircle2 className="text-success animate-scale-in h-4 w-4" />
          <span className="text-success font-medium">Saved</span>
        </>
      )}

      {status === 'error' && (
        <>
          <XCircle className="text-destructive animate-scale-in h-4 w-4" />
          <span className="text-destructive">{error || 'Error saving'}</span>
        </>
      )}
    </div>
  );
}
