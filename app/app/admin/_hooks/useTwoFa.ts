'use client';

import { useState, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';

// 2FA session timeout in milliseconds (10 minutes)
const TWO_FA_SESSION_TIMEOUT = 10 * 60 * 1000;

/**
 * Hook to manage 2FA status and verification state for admin users.
 *
 * Tracks whether 2FA is enabled, required, and currently verified.
 * Handles the 10-minute inactivity timeout for re-verification.
 */
export function useTwoFa() {
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  const { data: status, isLoading, refetch } = trpc.admin.getTwoFaStatus.useQuery(undefined, {
    // Refresh every 30 seconds to keep status up to date
    refetchInterval: 30 * 1000,
  });

  // Check if 2FA is enabled for this user
  const isEnabled = status?.enabled ?? false;

  // Check if 2FA setup is required (all admins must have 2FA)
  const isSetupRequired = status ? !status.enabled : false;

  // Check if 2FA verification is required (session expired)
  const isVerificationRequired = status?.twoFaRequired ?? false;

  // Check if currently verified (within 10 minute window)
  const isVerified = status?.twoFaVerified ?? false;

  // Lockout status
  const lockedUntil = status?.lockedUntil ? new Date(status.lockedUntil) : null;
  const isLocked = lockedUntil ? new Date() < lockedUntil : false;

  // Show setup modal if 2FA is not enabled
  useEffect(() => {
    if (!isLoading && isSetupRequired && !showSetupModal) {
      // Delay slightly to prevent flash
      const timer = setTimeout(() => {
        setShowSetupModal(true);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isLoading, isSetupRequired, showSetupModal]);

  // Show verify modal if verification is required
  useEffect(() => {
    if (!isLoading && isEnabled && isVerificationRequired && !showVerifyModal && !showSetupModal) {
      setShowVerifyModal(true);
    }
  }, [isLoading, isEnabled, isVerificationRequired, showVerifyModal, showSetupModal]);

  /**
   * Called after successful 2FA setup
   */
  const onSetupComplete = useCallback(() => {
    setShowSetupModal(false);
    refetch();
  }, [refetch]);

  /**
   * Called after successful 2FA verification
   */
  const onVerified = useCallback(() => {
    setShowVerifyModal(false);
    refetch();
  }, [refetch]);

  /**
   * Called when user cancels verification
   * (They can't proceed without verifying, but modal can be dismissed temporarily)
   */
  const onVerifyCancelled = useCallback(() => {
    setShowVerifyModal(false);
  }, []);

  /**
   * Manually trigger 2FA verification check
   */
  const requireVerification = useCallback(() => {
    if (isEnabled && !isVerified) {
      setShowVerifyModal(true);
    }
  }, [isEnabled, isVerified]);

  return {
    // Status
    isLoading,
    isEnabled,
    isSetupRequired,
    isVerificationRequired,
    isVerified,
    isLocked,
    lockedUntil,

    // Modal state
    showSetupModal,
    setShowSetupModal,
    showVerifyModal,
    setShowVerifyModal,

    // Callbacks
    onSetupComplete,
    onVerified,
    onVerifyCancelled,
    requireVerification,

    // Utility
    refetch,
  };
}

/**
 * Check if an error indicates 2FA verification is required.
 */
export function is2FaRequired(error: unknown): boolean {
  if (error && typeof error === 'object' && 'message' in error) {
    return (error as { message: string }).message === 'TWO_FA_REQUIRED';
  }
  return false;
}
