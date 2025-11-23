'use client';

import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Hook that redirects users with pending account deletion to the recovery page.
 * Must be used in client components.
 */
export function usePendingDeletionGuard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Only check when authenticated
    if (status !== 'authenticated') return;

    // If account is pending deletion, redirect to recovery page
    // (unless already on that page or auth pages)
    if (session?.user?.isPendingDeletion) {
      const allowedPaths = [
        '/auth/account-scheduled-deletion',
        '/auth/signin',
        '/auth/signout',
        '/api/',
      ];

      const isAllowed = allowedPaths.some((path) => pathname?.startsWith(path));

      if (!isAllowed) {
        router.replace('/auth/account-scheduled-deletion');
      }
    }
  }, [session, status, pathname, router]);

  return {
    isPendingDeletion: session?.user?.isPendingDeletion ?? false,
    isLoading: status === 'loading',
  };
}
