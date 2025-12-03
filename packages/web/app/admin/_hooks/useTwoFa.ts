'use client';

import { useState, useCallback } from 'react';

// 2FA session timeout in milliseconds (10 minutes)
// const TWO_FA_SESSION_TIMEOUT = 10 * 60 * 1000;

/**
 * Hook to manage 2FA status and verification state for admin users.
 *
 * Tracks whether 2FA is enabled, required, and currently verified.
 * Handles the 10-minute inactivity timeout for re-verification.
 *
 * TODO: Re-enable when 2FA is turned back on
 * Currently disabled - returns no-op values to bypass 2FA entirely.
 */
export function useTwoFa() {
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);

  // TODO: Re-enable when 2FA is turned back on
  // const { data: status, isLoading, refetch } = trpc.admin.getTwoFaStatus.useQuery(undefined, {
  //   refetchInterval: 30 * 1000,
  // });

  // 2FA is disabled - return safe defaults
  const isLoading = false;
  const isEnabled = false;
  const isSetupRequired = false;
  const isVerificationRequired = false;
  const isVerified = true;
  const lockedUntil = null;
  const isLocked = false;

  // No auto-show modals since 2FA is disabled

  const onSetupComplete = useCallback(() => {
    setShowSetupModal(false);
  }, []);

  const onVerified = useCallback(() => {
    setShowVerifyModal(false);
  }, []);

  const onVerifyCancelled = useCallback(() => {
    setShowVerifyModal(false);
  }, []);

  const requireVerification = useCallback(() => {
    // No-op since 2FA is disabled
  }, []);

  const refetch = useCallback(() => {
    // No-op since 2FA is disabled
  }, []);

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
