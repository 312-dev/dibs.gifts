'use client';

import dynamic from 'next/dynamic';

// Dynamically import confetti components to reduce initial bundle size
// These heavy dependencies (canvas-confetti) are only loaded when confetti is actually shown
export const DynamicCanvasConfettiEffect = dynamic(
  () => import('./CanvasConfettiEffect').then((mod) => mod.CanvasConfettiEffect),
  { ssr: false }
);

export const DynamicConfettiEffect = dynamic(
  () => import('./ConfettiEffect').then((mod) => mod.ConfettiEffect),
  { ssr: false }
);
