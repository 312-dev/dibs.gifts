'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { CanvasConfettiEffect } from './CanvasConfettiEffect';

const EightBitCursor = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 13 24"
    className="w-5 h-5"
  >
    <path d="M0 1h2v1h1v4h2v1h3v1h2v1h1v1h1v7h-1v3h-1v3H0v-3h-1v-2h-1v-2h-1v-2h-1v-1h-1v-3h3v1h1V2h1" fill="black" />
    <path d="M2 2v9h1V7h2v4h1V8h2v4h1V9h1v1h1v7h-1v3h-1v2h-8v-2h-1v-2h-1v-2h-1v-2h-1v-1h-1v-2h2v1h1v1h1V2" fill="white" />
  </svg>
);

export const LogoWithCursor = () => {
  const [isHovering, setIsHovering] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout>();

  const handleMouseEnter = () => {
    setIsHovering(true);
    if (buttonRef.current) {
      const buttonBounds = buttonRef.current.getBoundingClientRect();

      // At the click moment (96% of 0.8s animation = 768ms),
      // the cursor is at translateY(0.38rem) and translateX(0) from its starting position
      // Starting position is right: -8px, bottom: 2px (in rem, that's approximately -0.5rem, 0.125rem)
      // Click position is approximately right: -8px, bottom: -2.375rem (0.38rem down from 2px)

      // Calculate the cursor tip position at click moment
      const cursorStartX = buttonBounds.right - 8;
      const cursorStartY = buttonBounds.bottom - 2;

      // At click, cursor has moved down 0.38rem (6.08px)
      const cursorClickX = cursorStartX;
      const cursorClickY = cursorStartY + 6;

      // Create a DOMRect-like object for the cursor tip position
      const cursorRect = new DOMRect(cursorClickX, cursorClickY, 1, 1);
      setButtonRect(cursorRect);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3500);
    }, 740);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  };

  return (
    <Link
      href="/dashboard"
      className="shrink-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {showConfetti && <CanvasConfettiEffect variant="confetti-multi" duration={3000} buttonRect={buttonRect || undefined} />}

      <div className="inline-flex items-center gap-0.5 group">
        {/* Dib button */}
        <div
          ref={buttonRef}
          className={`relative bg-primary text-primary-content px-2 py-0.5 rounded-sm font-black text-2xl ${isHovering ? 'shadow-lg animate-button-press' : ''}`}
        >
          dib
          {/* 8-bit Cursor */}
          {isHovering && (
            <div
              className="absolute z-10 animate-cursor-click"
              style={{ right: '-8px', bottom: '2px' }}
            >
              <EightBitCursor />
            </div>
          )}
        </div>

        {/* Gifts text */}
        <span className="text-2xl font-black">
          <span className="text-foreground">.</span>
          <span className="text-accent">gifts</span>
        </span>
      </div>
    </Link>
  );
};
