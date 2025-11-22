'use client';

import React, { useState, useRef } from 'react';
import { ConfettiEffect } from './ConfettiEffect';
import { CanvasConfettiEffect } from './CanvasConfettiEffect';
import { Button } from '@/shared/ui';
import { Sparkles } from 'lucide-react';

type ConfettiVariant = 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves';

interface ConfettiTestButtonProps {
  className?: string;
}

export const ConfettiTestButton: React.FC<ConfettiTestButtonProps> = ({ className = '' }) => {
  const [activeEffect, setActiveEffect] = useState<ConfettiVariant | null>(null);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const confettiRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const isConfettiVariant = (variant: ConfettiVariant) => {
    return variant.startsWith('confetti-');
  };

  const triggerEffect = (variant: ConfettiVariant) => {
    const button = confettiRefs.current[variant];
    if (button) {
      setButtonRect(button.getBoundingClientRect());
    }
    setActiveEffect(variant);
    const duration = variant === 'leaves' ? 3500 : 3500;
    setTimeout(() => setActiveEffect(null), duration);
  };

  return (
    <div className={className}>
      {activeEffect && isConfettiVariant(activeEffect) && (
        <CanvasConfettiEffect
          variant={activeEffect as 'confetti-pink' | 'confetti-blue' | 'confetti-multi'}
          duration={3000}
          buttonRect={buttonRect || undefined}
        />
      )}
      {activeEffect && !isConfettiVariant(activeEffect) && (
        <ConfettiEffect
          variant={activeEffect}
          duration={activeEffect === 'leaves' ? 3000 : 3000}
          buttonRect={buttonRect || undefined}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          ref={(el) => {
            if (el) confettiRefs.current['confetti-pink'] = el;
          }}
          size="sm"
          variant="outline"
          onClick={() => triggerEffect('confetti-pink')}
          className="flex items-center gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Pink Confetti
        </Button>
        <Button
          ref={(el) => {
            if (el) confettiRefs.current['confetti-blue'] = el;
          }}
          size="sm"
          variant="outline"
          onClick={() => triggerEffect('confetti-blue')}
          className="flex items-center gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Blue Confetti
        </Button>
        <Button
          ref={(el) => {
            if (el) confettiRefs.current['confetti-multi'] = el;
          }}
          size="sm"
          variant="outline"
          onClick={() => triggerEffect('confetti-multi')}
          className="flex items-center gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Rainbow Confetti
        </Button>
        <Button
          ref={(el) => {
            if (el) confettiRefs.current['snowfall'] = el;
          }}
          size="sm"
          variant="outline"
          onClick={() => triggerEffect('snowfall')}
          className="flex items-center gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Snowfall
        </Button>
        <Button
          ref={(el) => {
            if (el) confettiRefs.current['leaves'] = el;
          }}
          size="sm"
          variant="outline"
          onClick={() => triggerEffect('leaves')}
          className="flex items-center gap-2"
        >
          <Sparkles className="h-4 w-4" />
          Falling Leaves
        </Button>
      </div>
    </div>
  );
};
