'use client';

import { ReactNode } from 'react';
import { usePendingDeletionGuard } from '@/lib/hooks/usePendingDeletionGuard';

interface PendingDeletionGuardProps {
  children: ReactNode;
}

/**
 * Wrapper component that redirects users with pending account deletion
 * to the recovery page where they must cancel deletion or stay logged out.
 */
export function PendingDeletionGuard({ children }: PendingDeletionGuardProps) {
  // This hook handles the redirect logic
  usePendingDeletionGuard();

  return <>{children}</>;
}
