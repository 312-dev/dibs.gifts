'use client';

import { Users, UserPlus, CreditCard, AlertTriangle } from 'lucide-react';
import { Modal } from '@/shared/ui/modal';

const STORAGE_KEY = 'groupDib_onboarding_seen';

interface GroupDibOnboardingModalProps {
  isOpen: boolean;
  onComplete: () => void;
}

/**
 * Check if the user has seen the group dib onboarding modal.
 * Returns true if seen (skip onboarding), false if not seen (show onboarding).
 */
export function hasSeenGroupDibOnboarding(): boolean {
  if (typeof window === 'undefined') return true; // SSR safety - skip onboarding
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return true; // If localStorage fails, skip onboarding
  }
}

/**
 * Reset the group dib onboarding flag (for testing purposes).
 */
export function resetGroupDibOnboarding(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

/**
 * Modal that explains how group dibs work.
 * Shown once before a user starts or joins their first group dib.
 */
export function GroupDibOnboardingModal({ isOpen, onComplete }: GroupDibOnboardingModalProps) {
  const handleComplete = () => {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // Ignore storage errors
    }
    onComplete();
  };

  return (
    <Modal opened={isOpen} onClose={handleComplete} size="md">
      <div className="space-y-6">
        {/* Hero section */}
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <h3 className="font-heading text-xl font-bold mb-2">Welcome to Group Dibs!</h3>
          <p className="text-base-content/70">
            Team up with others to gift expensive items together.
          </p>
        </div>

        {/* How it works */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm uppercase tracking-wide text-base-content/50">
            How it works
          </h4>

          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="font-medium">Start or join</p>
                <p className="text-sm text-base-content/60">
                  Anyone can start a group dib, and others in your group can join in
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="font-medium">Split the cost</p>
                <p className="text-sm text-base-content/60">
                  Everyone chips in equally by default, or you can adjust your share
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="font-medium">Coordinate payment</p>
                <p className="text-sm text-base-content/60">
                  Payment happens outside the app via Venmo, PayPal, Zelle, etc.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Important note */}
        <div className="flex items-start gap-2 text-sm text-warning bg-warning/10 rounded-lg p-3">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <strong>Note:</strong> If you start a group dib and no one joins, you&apos;ll be responsible for the full amount.
          </span>
        </div>

        {/* CTA */}
        <button onClick={handleComplete} className="btn btn-primary w-full">
          Got it, let&apos;s go!
        </button>
      </div>
    </Modal>
  );
}
