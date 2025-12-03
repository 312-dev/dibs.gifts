'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { TRPCClientError } from '@trpc/client';

/**
 * Hook to manage admin elevation state and check if re-auth is needed.
 * Also tracks 2FA verification status.
 *
 * Usage:
 * ```tsx
 * const { isElevated, showElevationModal, setShowElevationModal, withElevation } = useElevation();
 *
 * // Before a sensitive action
 * const handleSuspend = () => {
 *   withElevation(() => {
 *     // Your sensitive action here
 *     suspendUser.mutate({ userId });
 *   });
 * };
 *
 * // In your JSX
 * <ElevationModal
 *   opened={showElevationModal}
 *   onClose={() => setShowElevationModal(false)}
 *   onElevated={() => {
 *     setShowElevationModal(false);
 *     pendingAction?.();
 *   }}
 * />
 * ```
 */
export function useElevation() {
  const [showElevationModal, setShowElevationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const { data: elevationStatus } = trpc.admin.checkElevation.useQuery(undefined, {
    // Refresh every minute to keep elevation status up to date
    refetchInterval: 60 * 1000,
  });

  // TODO: Re-enable when 2FA is turned back on
  // const { data: twoFaStatus } = trpc.admin.getTwoFaStatus.useQuery(undefined, {
  //   refetchInterval: 30 * 1000,
  // });

  const isElevated = elevationStatus?.isElevated ?? false;
  const elevatedUntil = elevationStatus?.elevatedUntil ?? null;

  // 2FA state - disabled, return safe defaults
  // TODO: Re-enable when 2FA is turned back on
  const is2FaEnabled = false;
  const is2FaVerified = true;
  const is2FaRequired = false;

  /**
   * Wraps an action that requires elevation.
   * If already elevated, executes immediately.
   * If not elevated, shows the modal and stores the action for later.
   */
  const withElevation = useCallback(
    (action: () => void) => {
      if (isElevated) {
        action();
      } else {
        setPendingAction(() => action);
        setShowElevationModal(true);
      }
    },
    [isElevated]
  );

  /**
   * Called when elevation is successful.
   * Executes any pending action.
   */
  const onElevated = useCallback(() => {
    setShowElevationModal(false);
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
    }
  }, [pendingAction]);

  /**
   * Called when elevation modal is closed without success.
   * Clears the pending action.
   */
  const onElevationCancelled = useCallback(() => {
    setShowElevationModal(false);
    setPendingAction(null);
  }, []);

  return {
    isElevated,
    elevatedUntil,
    showElevationModal,
    setShowElevationModal,
    pendingAction,
    withElevation,
    onElevated,
    onElevationCancelled,
    // 2FA state
    is2FaEnabled,
    is2FaVerified,
    is2FaRequired,
  };
}

/**
 * Helper to check if an error is a re-auth required error.
 * This is thrown by sensitiveAdminProcedure when elevation is needed.
 */
export function isReauthRequired(error: unknown): boolean {
  if (error instanceof TRPCClientError) {
    return (
      error.data?.code === 'PRECONDITION_FAILED' &&
      error.message === 'REAUTH_REQUIRED'
    );
  }
  return false;
}

/**
 * Helper to check if an error indicates 2FA setup is required.
 */
export function is2FaSetupRequired(error: unknown): boolean {
  if (error instanceof TRPCClientError) {
    return (
      error.data?.code === 'PRECONDITION_FAILED' &&
      error.message === 'TWO_FA_SETUP_REQUIRED'
    );
  }
  return false;
}

/**
 * Helper to check if an error indicates 2FA verification is required.
 */
export function is2FaVerificationRequired(error: unknown): boolean {
  if (error instanceof TRPCClientError) {
    return (
      error.data?.code === 'PRECONDITION_FAILED' &&
      error.message === 'TWO_FA_REQUIRED'
    );
  }
  return false;
}
