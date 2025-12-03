'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui/button';
import { Cookie } from 'lucide-react';

const COOKIE_NOTICE_KEY = 'cookie-notice-dismissed';

interface CookieConsentProps {
  className?: string;
}

/**
 * Informational cookie notice banner.
 *
 * Since we only use essential cookies (NextAuth session) and localStorage
 * for user preferences, no consent is legally required under GDPR.
 * This banner simply informs users about our cookie usage.
 */
export function CookieConsent({ className }: CookieConsentProps) {
  const [showBanner, setShowBanner] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Check if user has already dismissed the notice
    const dismissed = localStorage.getItem(COOKIE_NOTICE_KEY);
    if (!dismissed) {
      // Small delay to prevent flash on page load
      const timer = setTimeout(() => {
        setShowBanner(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(COOKIE_NOTICE_KEY, new Date().toISOString());
    setIsAnimating(true);
    setTimeout(() => setShowBanner(false), 300);
  };

  if (!showBanner) return null;

  return (
    <div
      className={`fixed bottom-0 inset-x-0 z-50 p-4 transition-all duration-300 ${
        isAnimating ? 'translate-y-full opacity-0' : 'translate-y-0 opacity-100'
      } ${className || ''}`}
    >
      <div className="mx-auto max-w-5xl">
        <div className="bg-neutral text-neutral-content border border-neutral-content/20 rounded-lg shadow-2xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex gap-3 flex-1">
              <Cookie className="h-6 w-6 text-primary shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium mb-1">
                  We use cookies
                </p>
                <p className="text-sm opacity-80">
                  We use essential cookies to make this site work. We do not use any third-party tracking or analytics cookies.{' '}
                  <Link href="/privacy#cookies" className="link link-primary">
                    Learn more
                  </Link>
                </p>
              </div>
            </div>
            <Button
              size="sm"
              onClick={handleDismiss}
              className="w-full sm:w-auto"
            >
              Got it
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper function to reset cookie notice (for testing)
export function resetCookieNotice(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(COOKIE_NOTICE_KEY);
}
