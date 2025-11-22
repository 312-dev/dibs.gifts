'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { Gift, ChevronDown } from 'lucide-react';
import { CanvasConfettiEffect } from '../CanvasConfettiEffect';

const EightBitCursor = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 13 24"
    className="w-6 h-6"
  >
    <path d="M0 1h2v1h1v4h2v1h3v1h2v1h1v1h1v7h-1v3h-1v3H0v-3h-1v-2h-1v-2h-1v-2h-1v-1h-1v-3h3v1h1V2h1" fill="black" />
    <path d="M2 2v9h1V7h2v4h1V8h2v4h1V9h1v1h1v7h-1v3h-1v2h-8v-2h-1v-2h-1v-2h-1v-2h-1v-1h-1v-2h2v1h1v1h1V2" fill="white" />
  </svg>
);

const GiftBow = ({ className = "" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 300 300"
    className={`text-primary-content ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="24"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M 45 85 Q 15 50 40 20 Q 85 35 105 75 Q 80 100 45 85 Z" />
    <path d="M 255 85 Q 285 50 260 20 Q 215 35 195 75 Q 220 100 255 85 Z" />
    <circle cx="150" cy="90" r="20" />
  </svg>
);

const FloatingGift = ({ className, delay = "0s" }: { className: string; delay?: string }) => (
  <div
    className={`absolute opacity-20 ${className}`}
    style={{ animationDelay: delay }}
  >
    <Gift className="w-full h-full text-primary" />
  </div>
);

export const HeroSection = () => {
  const [isHovering, setIsHovering] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  const handleMouseEnter = () => {
    setIsHovering(true);
    if (buttonRef.current) {
      const buttonBounds = buttonRef.current.getBoundingClientRect();
      // Center of the "dib" logo
      const centerX = buttonBounds.left + buttonBounds.width / 2;
      const centerY = buttonBounds.top + buttonBounds.height / 2;
      const centerRect = new DOMRect(centerX, centerY, 1, 1);
      setButtonRect(centerRect);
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

  const scrollToHowItWorks = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative min-h-[80vh] flex flex-col items-center justify-center px-4 py-16 overflow-hidden">
      {showConfetti && <CanvasConfettiEffect variant="confetti-multi" duration={3000} buttonRect={buttonRect || undefined} />}

      {/* Main content */}
      <div className="text-center max-w-4xl mx-auto z-10">
        {/* Animated Logo */}
        <div
          className="inline-block mb-12"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div className="inline-flex items-center gap-1 group cursor-pointer select-none">
            <div
              ref={buttonRef}
              className={`relative bg-base-100 text-primary px-6 py-2 rounded-xl font-black text-6xl md:text-8xl shadow-xl border-2 border-base-200 ${isHovering ? 'scale-105 rotate-2' : ''} transition-all duration-300`}
            >
              <GiftBow className="absolute w-16 h-16 -top-6 left-1/2 -translate-x-1/2 z-10 text-primary" />
              <span className="relative z-20 text-primary tracking-tighter">dib</span>
            </div>
            <span className="text-6xl md:text-8xl font-black tracking-tighter text-base-content">
              .gifts
            </span>
          </div>
        </div>

        {/* Tagline */}
        <h1 className="text-4xl md:text-6xl font-black font-heading text-base-content mb-6 leading-tight">
          One wishlist every group <span className="text-primary inline-block transform -rotate-2 decoration-wavy underline decoration-warning">actually uses</span>.
        </h1>
        <p className="text-xl md:text-2xl text-base-content/70 mb-12 max-w-2xl mx-auto leading-relaxed">
          Share one simple link, let people quietly call dibs, and keep track of who is getting what—without spreadsheets, group chat chaos, or surprise duplicate gifts.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-4 justify-center items-center mb-20">
          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto justify-center">
            <Link
              href="/auth/signin"
              className="btn btn-primary btn-lg btn-3d btn-3d-primary text-lg px-10 h-14 font-bold"
            >
              Start Your Wishlist
            </Link>
            <button
              onClick={scrollToHowItWorks}
              className="btn btn-ghost btn-lg text-lg gap-2 h-14"
            >
              See How It Works
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
          <Link
            href="/auth/signin"
            aria-label="Already using dib.gifts? Sign in"
            className="btn btn-outline btn-sm sm:btn-md uppercase tracking-wide"
          >
            Already using dib.gifts? <span className="font-semibold">Sign in</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
