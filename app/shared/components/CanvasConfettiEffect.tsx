'use client';

import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

type ConfettiVariant = 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves';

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
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    // Track if cleanup has already run to prevent double-removal
    let isCleanedUp = false;

    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.left = '0';
    canvas.style.top = '0';
    canvas.style.zIndex = '9999';
    canvas.style.pointerEvents = 'none';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    confettiRef.current = confetti.create(canvas, {
      resize: true,
      useWorker: true,
    });

    // Safe cleanup helper that checks if canvas is still in DOM
    const safeRemoveCanvas = () => {
      if (!isCleanedUp && canvas) {
        isCleanedUp = true;
        try {
          canvas.parentNode?.removeChild(canvas);
        } catch {
          // Ignore errors if canvas was already removed or parent is gone
        }
      }
    };

    // For snowfall and leaves, we need continuous emission from the top
    if (variant === 'snowfall' || variant === 'leaves') {
      const endTime = Date.now() + duration;
      let frameCount = 0;

      const frame = () => {
        if (Date.now() < endTime && confettiRef.current) {
          frameCount++;
          if (variant === 'snowfall') {
            // Snowflakes falling gently from random positions at the top
            // Emit more particles initially for faster visual feedback
            const particleCount = frameCount < 20 ? 10 : 4;
            confettiRef.current({
              particleCount,
              startVelocity: 3,
              spread: 180,
              origin: { x: Math.random(), y: 0 },
              colors: ['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc'],
              shapes: ['circle'],
              scalar: 0.7,
              gravity: 0.4,
              drift: Math.random() * 1 - 0.5,
              ticks: 1500,
              decay: 0.98,
            });
          } else if (variant === 'leaves') {
            // Autumn leaves falling gently from random positions at the top
            // Emit more particles initially for faster visual feedback
            const particleCount = frameCount < 20 ? 8 : 3;
            confettiRef.current({
              particleCount,
              startVelocity: 4,
              spread: 180,
              origin: { x: Math.random(), y: 0 },
              colors: ['#ea580c', '#dc2626', '#ca8a04', '#a16207', '#854d0e'],
              shapes: ['circle'],
              scalar: 1.0,
              gravity: 0.5,
              drift: Math.random() * 1.5 - 0.75,
              ticks: 1500,
              decay: 0.98,
            });
          }
          animationRef.current = requestAnimationFrame(frame);
        }
      };

      frame();
    } else {
      // Standard confetti burst from top center of button
      const origin = buttonRect
        ? {
            x: (buttonRect.left + buttonRect.width / 2) / window.innerWidth,
            y: buttonRect.top / window.innerHeight,
          }
        : { x: 0.5, y: 0.6 };

      const getConfettiConfig = () => {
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
          default:
            return {
              particleCount: 100,
              spread: 70,
              origin,
              colors: ['#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#f97316', '#06b6d4'],
              scalar: 1.2,
              startVelocity: 20,
            };
        }
      };

      const config = getConfettiConfig();

      if (confettiRef.current) {
        confettiRef.current({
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
          shapes: ['circle'],
        });
      }
    }

    const timeout = setTimeout(() => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      safeRemoveCanvas();
      confettiRef.current = null;
    }, duration + 500);

    return () => {
      clearTimeout(timeout);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      safeRemoveCanvas();
    };
  }, [variant, duration, buttonRect]);

  return null;
};
