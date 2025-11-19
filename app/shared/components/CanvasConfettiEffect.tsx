'use client';

import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

type ConfettiVariant = 'confetti-pink' | 'confetti-blue' | 'confetti-multi';

interface CanvasConfettiEffectProps {
  variant?: ConfettiVariant;
  duration?: number;
  buttonRect?: DOMRect;
}

export const CanvasConfettiEffect: React.FC<CanvasConfettiEffectProps> = ({
  variant = 'confetti-pink',
  duration = 3000,
  buttonRect,
}) => {
  const confettiRef = useRef<ReturnType<typeof confetti.create> | null>(null);

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.zIndex = '50';
    canvas.style.pointerEvents = 'none';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    confettiRef.current = confetti.create(canvas, {
      resize: true,
      useWorker: true,
    });

    const getConfettiConfig = () => {
      const origin = buttonRect
        ? {
            x: (buttonRect.left + buttonRect.width / 2) / window.innerWidth,
            y: (buttonRect.top + buttonRect.height / 2) / window.innerHeight,
          }
        : { x: 0.5, y: 0.6 };

      switch (variant) {
        case 'confetti-pink':
          return {
            particleCount: 80,
            spread: 60,
            origin,
            colors: ['#ec4899', '#f472b6', '#fbcfe8', '#fce7f3'],
            scalar: 1.2,
            startVelocity: 20,
          };
        case 'confetti-blue':
          return {
            particleCount: 80,
            spread: 60,
            origin,
            colors: ['#3b82f6', '#60a5fa', '#93c5fd', '#dbeafe'],
            scalar: 1.2,
            startVelocity: 20,
          };
        case 'confetti-multi':
          return {
            particleCount: 100,
            spread: 70,
            origin,
            colors: ['#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f97316', '#06b6d4'],
            scalar: 1.2,
            startVelocity: 20,
          };
        default:
          return {
            particleCount: 80,
            spread: 60,
            origin,
            colors: ['#ec4899', '#f472b6', '#fbcfe8', '#fce7f3'],
            scalar: 1.2,
            startVelocity: 20,
          };
      }
    };

    const config = getConfettiConfig();

    if (confettiRef.current) {
      const confettiConfig: any = {
        particleCount: config.particleCount,
        spread: config.spread,
        startVelocity: config.startVelocity || 30,
        angle: 90,
        decay: 0.94,
        gravity: 0.8,
        ticks: 200,
        origin: config.origin,
        colors: config.colors,
        scalar: config.scalar,
        shapes: ['ribbon'],
      };
      confettiRef.current(confettiConfig);
    }

    const timeout = setTimeout(() => {
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
      confettiRef.current = null;
    }, duration + 500);

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('resize', handleResize);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [variant, duration]);

  return null;
};
