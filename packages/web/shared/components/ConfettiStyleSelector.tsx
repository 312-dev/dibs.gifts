'use client';

import { useState, useRef, useCallback } from 'react';
import { CONFETTI_OPTIONS, ConfettiStyleType } from '@/shared/types/confetti';
import { DynamicCanvasConfettiEffect } from './DynamicConfetti';

interface ConfettiStyleSelectorProps {
  value: ConfettiStyleType;
  onChange: (value: ConfettiStyleType) => void;
  label?: string;
  description?: string;
}

export function ConfettiStyleSelector({
  value,
  onChange,
  label = 'Dibs Effect',
  description = 'Plays when someone dibs an item',
}: ConfettiStyleSelectorProps) {
  const [showPreviewConfetti, setShowPreviewConfetti] = useState(false);
  const [previewVariant, setPreviewVariant] = useState<'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves' | null>(null);
  const [previewButtonRect, setPreviewButtonRect] = useState<DOMRect | null>(null);
  const [previewConfettiKey, setPreviewConfettiKey] = useState(0);
  const confettiHoverDelayRef = useRef<NodeJS.Timeout | null>(null);
  const confettiTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = useCallback((e: React.MouseEvent<HTMLButtonElement>, optionValue: string) => {
    const isEffectVariant = optionValue !== 'none';
    if (isEffectVariant) {
      // Cancel any existing hover delay
      if (confettiHoverDelayRef.current) {
        clearTimeout(confettiHoverDelayRef.current);
      }
      // Get button position for confetti origin
      const rect = e.currentTarget.getBoundingClientRect();
      // Wait 500ms before triggering the preview
      confettiHoverDelayRef.current = setTimeout(() => {
        // Cancel any existing animation timeout
        if (confettiTimeoutRef.current) {
          clearTimeout(confettiTimeoutRef.current);
        }
        setPreviewButtonRect(rect);
        // Trigger preview
        setPreviewVariant(optionValue as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves');
        setPreviewConfettiKey(prev => prev + 1);
        setShowPreviewConfetti(true);
        // Auto-hide after duration
        confettiTimeoutRef.current = setTimeout(() => {
          setShowPreviewConfetti(false);
          setPreviewVariant(null);
          setPreviewButtonRect(null);
        }, 3000);
      }, 500);
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    // Cancel pending hover delay if user moves away before 500ms
    if (confettiHoverDelayRef.current) {
      clearTimeout(confettiHoverDelayRef.current);
      confettiHoverDelayRef.current = null;
    }
  }, []);

  return (
    <div>
      {label && <label className="label font-medium">{label}</label>}
      <div className="grid grid-cols-3 gap-2 mt-2">
        {CONFETTI_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value as ConfettiStyleType)}
            onMouseEnter={(e) => handleMouseEnter(e, option.value)}
            onMouseLeave={handleMouseLeave}
            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
              value === option.value
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-base-300 hover:border-base-content/30 hover:bg-base-200/50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      {description && (
        <p className="text-base-content/60 mt-2 text-sm">
          {description}
        </p>
      )}
      {/* Preview Confetti Effect */}
      {showPreviewConfetti && previewVariant && (
        <DynamicCanvasConfettiEffect
          key={previewConfettiKey}
          variant={previewVariant}
          buttonRect={previewButtonRect || undefined}
          duration={2500}
        />
      )}
    </div>
  );
}
