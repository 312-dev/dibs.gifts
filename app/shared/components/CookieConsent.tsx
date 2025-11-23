'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui/button';
import { X, Cookie } from 'lucide-react';

const COOKIE_CONSENT_KEY = 'cookie-consent';

interface CookieConsentProps {
  className?: string;
}

export function CookieConsent({ className }: CookieConsentProps) {
  const [showBanner, setShowBanner] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    // Check if user has already given consent
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      // Small delay to prevent flash on page load
      const timer = setTimeout(() => {
        setShowBanner(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({
      accepted: true,
      timestamp: new Date().toISOString(),
    }));
    setIsAnimating(true);
    setTimeout(() => setShowBanner(false), 300);
  };

  const handleDecline = () => {
    // Store that user declined but essential cookies are still used
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({
      accepted: false,
      essentialOnly: true,
      timestamp: new Date().toISOString(),
    }));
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
      <div className="mx-auto max-w-4xl">
        <div className="bg-base-200 border border-base-300 rounded-lg shadow-xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex gap-3 flex-1">
              <Cookie className="h-6 w-6 text-primary shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-base-content mb-1">
                  We use cookies
                </p>
                <p className="text-sm text-base-content/70">
                  We use essential cookies to make this site work. We do not use any third-party tracking or analytics cookies.{' '}
                  <Link href="/privacy#cookies" className="link link-primary">
                    Learn more
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDecline}
                className="flex-1 sm:flex-initial"
              >
                Essential only
              </Button>
              <Button
                size="sm"
                onClick={handleAccept}
                className="flex-1 sm:flex-initial"
              >
                Accept all
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper function to check if user has consented
export function hasAcceptedCookies(): boolean {
  if (typeof window === 'undefined') return false;
  const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
  if (!consent) return false;
  try {
    const parsed = JSON.parse(consent);
    return parsed.accepted === true;
  } catch {
    return false;
  }
}

// Helper function to check if user has made any choice
export function hasMadeCookieChoice(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(COOKIE_CONSENT_KEY) !== null;
}

// Helper function to reset cookie consent (for testing)
export function resetCookieConsent(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(COOKIE_CONSENT_KEY);
}
