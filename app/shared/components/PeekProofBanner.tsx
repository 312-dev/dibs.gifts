'use client';

import { EyeOff } from 'lucide-react';
import { usePeekProofMode } from '@/lib/hooks/usePeekProofMode';

export function PeekProofBanner() {
  const { isPeekProofActive, disablePeekProof } = usePeekProofMode();

  if (!isPeekProofActive) return null;

  return (
    <div
      className="peek-proof-banner fixed top-0 left-0 right-0 z-[60] bg-info text-info-content px-4 py-2.5 flex items-center justify-center gap-3 shadow-md"
      role="alert"
      aria-live="polite"
    >
      <EyeOff className="h-4 w-4 shrink-0" />
      <span className="text-sm font-medium">
        Peek-Proof Mode is on &mdash; dib information is hidden
      </span>
      <button
        onClick={disablePeekProof}
        className="btn btn-xs bg-info-content text-info hover:bg-info-content/80 border-none ml-2 gap-1"
        aria-label="Turn off Peek-Proof Mode"
      >
        Turn Off
      </button>
    </div>
  );
}
