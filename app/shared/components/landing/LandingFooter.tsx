'use client';

import React from 'react';
import { Heart } from 'lucide-react';
import { heroPhotoCredit } from './HeroSection';

const GiftBow = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 300 300"
    className="absolute w-6 h-6 -top-2 left-1/2 -translate-x-1/2 z-10 text-primary-content"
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

export const LandingFooter = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="py-12 px-4 bg-base-200 border-t border-base-300">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col items-center gap-6">
          {/* Mini Logo */}
          <div className="inline-flex items-center gap-0.5">
            <div className="relative bg-white text-primary px-2 py-0.5 rounded-sm font-black text-lg shadow-sm">
              <GiftBow />
              <span className="relative z-20 text-primary">dib</span>
            </div>
            <span className="text-lg font-black">
              <span className="text-primary-content">.</span>
              <span className="text-primary-content">gifts</span>
            </span>
          </div>

          {/* Tagline */}
          <p className="text-base-content/60 text-sm text-center max-w-md">
            The fun way to share wishlists with any group.
            No ads, no premium tiers, just gifts.
          </p>

          {/* Made with love */}
          <p className="text-base-content/40 text-xs flex items-center gap-1">
            Made with <Heart className="w-3 h-3 text-error fill-error" /> for groups who love giving
          </p>

          {/* Links */}
          <div className="text-base-content/50 text-sm flex flex-wrap justify-center gap-x-4 gap-y-1">
            <a href="/help" className="hover:underline hover:text-base-content/70">
              Help Center
            </a>
            <span>·</span>
            <a href="/help/contact" className="hover:underline hover:text-base-content/70">
              Contact Us
            </a>
          </div>

          {/* Copyright and photo credits */}
          <div className="text-base-content/30 text-xs flex flex-wrap justify-center gap-x-3 gap-y-1">
            <span>© {currentYear} dib.gifts</span>
            <span>·</span>
            <span>
              Photo by{' '}
              <a href={heroPhotoCredit.photographerUrl} target="_blank" rel="noreferrer" className="hover:underline">
                {heroPhotoCredit.photographer}
              </a>
              {' '}on{' '}
              <a href="https://unsplash.com" target="_blank" rel="noreferrer" className="hover:underline">
                Unsplash
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
