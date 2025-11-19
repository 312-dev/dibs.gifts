'use client';

import React from 'react';
import Link from 'next/link';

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
  return (
    <Link
      href="/dashboard"
      className="transition-colors hover:opacity-80 shrink-0"
    >
      <div className="inline-flex items-center gap-0.5 group">
        {/* Dib button */}
        <div className="relative bg-primary text-primary-content px-2 py-0.5 rounded-sm font-black text-2xl transition-all duration-150 ease-out group-hover:shadow-lg group-hover:-translate-y-0.5">
          dib
          {/* 8-bit Cursor */}
          <div className="absolute group-hover:animate-cursor-click z-10" style={{ right: '-8px', bottom: '-10px' }}>
            <EightBitCursor />
          </div>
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
