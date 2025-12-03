'use client';

import React from 'react';
import { LogoWithCursor } from '@/shared/components/LogoWithCursor';
import { Check } from 'lucide-react';

const defaultHighlights = [
  'Share one wishlist link with every group you organize',
  'Calling dibs keeps surprises safe and prevents duplicate gifts',
  'Email magic links mean nobody has to remember a password',
];

const defaultTitle = 'The simplest way to keep gifts organized for every group';
const defaultDescription = 'Plan birthdays, holidays, reunions, and secret gift swaps without spreadsheets or chat chaos.';

type AuthShellProps = {
  children: React.ReactNode;
  promoTitle?: string;
  promoDescription?: string;
  promoHighlights?: string[];
  promoFooter?: React.ReactNode;
};

export const AuthShell = ({
  children,
  promoTitle = defaultTitle,
  promoDescription = defaultDescription,
  promoHighlights = defaultHighlights,
  promoFooter,
}: AuthShellProps) => {
  return (
    <div className="relative min-h-screen overflow-hidden bg-base-200">
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(79,70,229,0.15),transparent_45%)]"
        aria-hidden
      />
      <div
        className="absolute inset-y-0 left-1/2 w-1/2 bg-linear-to-br from-primary/5 via-secondary/5 to-accent/10 blur-3xl opacity-70"
        aria-hidden
      />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-6 sm:py-12">
        <div className="w-full max-w-6xl">
          {/* Mobile: Show logo and simplified header above form */}
          <div className="lg:hidden mb-6 text-center max-w-md mx-auto">
            <div className="flex justify-center mb-3">
              <LogoWithCursor />
            </div>
            <h1 className="text-lg sm:text-xl font-bold font-heading text-base-content leading-snug px-2">
              {promoTitle}
            </h1>
          </div>

          {/* Desktop: Two-column layout */}
          <div className="hidden lg:grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-stretch">
            <aside className="rounded-4xl border border-base-200/80 bg-base-100/80 p-8 sm:p-10 shadow-[0_20px_80px_-40px_rgba(15,23,42,0.9)] backdrop-blur">
              <div className="mb-8">
                <LogoWithCursor />
              </div>
              <h1 className="text-3xl sm:text-4xl font-black font-heading text-base-content leading-tight mb-4">
                {promoTitle}
              </h1>
              <p className="text-base-content/70 mb-6 text-lg">{promoDescription}</p>
              <ul className="space-y-3">
                {promoHighlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-3 text-base text-base-content/80">
                    <span className="mt-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                      <Check className="h-3.5 w-3.5 text-primary" />
                    </span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
              {promoFooter && <div className="mt-8">{promoFooter}</div>}
            </aside>

            <div className="flex items-center">
              <div className="w-full">
                {children}
              </div>
            </div>
          </div>

          {/* Mobile: Form only, centered */}
          <div className="lg:hidden flex justify-center">
            <div className="w-full max-w-md">
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
