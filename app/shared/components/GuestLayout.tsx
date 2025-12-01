'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui';
import { LogoWithCursor } from './LogoWithCursor';
import { Footer } from './Footer';
import { ThemeSync } from './ThemeSync';

interface GuestLayoutProps {
  children: ReactNode;
  /** Optional callback URL to redirect to after sign-in */
  callbackUrl?: string;
}

/**
 * A simplified layout for unauthenticated users viewing public wishlists.
 * Shows a minimal header with logo and sign-in button.
 */
export function GuestLayout({ children, callbackUrl }: GuestLayoutProps) {
  const signInUrl = callbackUrl
    ? `/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : '/auth/signin';

  return (
    <div className="bg-base-100 min-h-screen flex flex-col">
      <ThemeSync />

      {/* Simplified Guest Navigation - matches main Navigation styling */}
      <nav className="sticky top-0 z-40 bg-primary shadow-xl">
        <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex h-20 items-center justify-between">
            {/* Logo */}
            <LogoWithCursor href="/" lightText />

            {/* Sign In CTA */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-primary-content/80 hidden sm:inline">
                Make wishlists fun again!
              </span>
              <Link href={signInUrl}>
                <Button size="sm" variant="secondary">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="py-8 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
