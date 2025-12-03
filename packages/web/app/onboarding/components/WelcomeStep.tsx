'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui/button';
import { Gift, Users, Lock } from 'lucide-react';

interface WelcomeStepProps {
  onContinue: (consentData: { privacyConsent: boolean; emailConsent: boolean }) => void;
  /** Compact mode for use in modals */
  compact?: boolean;
}

export function WelcomeStep({ onContinue, compact = false }: WelcomeStepProps) {
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);

  const canContinue = privacyConsent;

  const handleContinue = () => {
    onContinue({ privacyConsent, emailConsent });
  };

  if (compact) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h3 className="text-xl font-bold">Welcome to Dibgifts!</h3>
          <p className="text-base-content/60">Just a few quick steps to set up your account</p>
        </div>

        <div className="space-y-4 text-left">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox checkbox-primary mt-0.5"
              checked={privacyConsent}
              onChange={(e) => setPrivacyConsent(e.target.checked)}
            />
            <span className="text-sm">
              I have read and agree to the{' '}
              <Link href="/privacy" target="_blank" className="link link-primary">
                Privacy Policy
              </Link>{' '}
              and{' '}
              <Link href="/terms" target="_blank" className="link link-primary">
                Terms of Service
              </Link>
              . <span className="text-error">*</span>
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox checkbox-primary mt-0.5"
              checked={emailConsent}
              onChange={(e) => setEmailConsent(e.target.checked)}
            />
            <span className="text-sm text-base-content/80">
              I would like to receive email notifications about group activities and dibs.
            </span>
          </label>
        </div>

        <Button
          onClick={handleContinue}
          className="w-full"
          disabled={!canContinue}
        >
          Continue
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-center">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold">Welcome to Dibgifts!</h1>
        <p className="text-base-content/60 text-xl">Let&apos;s get you set up in just a few steps</p>
      </div>

      <div className="mx-auto max-w-md space-y-4 py-8 text-left">
        <div className="flex gap-4">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
            <Gift className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="mb-1 font-semibold">Create & Share Wishlists</h3>
            <p className="text-base-content/60 text-sm">
              Make wishlists for birthdays, holidays, and special occasions
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-secondary/10">
            <Users className="h-6 w-6 text-secondary" />
          </div>
          <div>
            <h3 className="mb-1 font-semibold">Connect with Family & Friends</h3>
            <p className="text-base-content/60 text-sm">
              Create groups to share wishlists and coordinate gift-giving
            </p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-accent/10">
            <Lock className="h-6 w-6 text-accent" />
          </div>
          <div>
            <h3 className="mb-1 font-semibold">Private & Secure</h3>
            <p className="text-base-content/60 text-sm">
              Your information is encrypted and private by default
            </p>
          </div>
        </div>
      </div>

      {/* Consent Section */}
      <div className="mx-auto max-w-md space-y-4 pt-4 text-left border-t border-base-300">
        <p className="text-sm text-base-content/70 pt-4">
          Before continuing, please review and accept our terms:
        </p>

        {/* Privacy Policy & Terms Consent (Required) */}
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="checkbox checkbox-primary mt-0.5"
            checked={privacyConsent}
            onChange={(e) => setPrivacyConsent(e.target.checked)}
          />
          <span className="text-sm">
            I have read and agree to the{' '}
            <Link href="/privacy" target="_blank" className="link link-primary">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/terms" target="_blank" className="link link-primary">
              Terms of Service
            </Link>
            . <span className="text-error">*</span>
          </span>
        </label>

        {/* Email Notifications Consent (Optional) */}
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            className="checkbox checkbox-primary mt-0.5"
            checked={emailConsent}
            onChange={(e) => setEmailConsent(e.target.checked)}
          />
          <span className="text-sm text-base-content/80">
            I would like to receive email notifications about group activities, dibs, and updates.
            <span className="block text-xs text-base-content/60 mt-1">
              (You can change this anytime in settings)
            </span>
          </span>
        </label>
      </div>

      <div className="pt-6">
        <Button
          onClick={handleContinue}
          className="px-12"
          disabled={!canContinue}
        >
          Get Started
        </Button>
        {!canContinue && (
          <p className="text-xs text-base-content/50 mt-2">
            Please accept the Privacy Policy and Terms of Service to continue
          </p>
        )}
      </div>
    </div>
  );
}
