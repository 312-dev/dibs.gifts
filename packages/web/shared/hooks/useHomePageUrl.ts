'use client';

import { trpc } from '@/lib/trpc/client';

/**
 * Hook that returns the URL for the user's configured home page preference.
 * Falls back to '/dashboard' if no preference is set or while loading.
 */
export function useHomePageUrl(): string {
  const { data: preference } = trpc.user.getHomePagePreference.useQuery();

  if (!preference) {
    return '/dashboard';
  }

  switch (preference.type) {
    case 'dashboard':
      return '/dashboard';
    case 'wishlists':
      return '/wishlists';
    case 'groups':
      return '/groups';
    case 'group':
      return preference.groupId ? `/groups/${preference.groupId}` : '/dashboard';
    default:
      return '/dashboard';
  }
}

/**
 * Utility function to convert a home page preference to a URL.
 * For use outside of React components (e.g., in auth callbacks).
 */
export function getHomePageUrlFromPreference(preference: { type: string; groupId?: string | null } | null): string {
  if (!preference) {
    return '/dashboard';
  }

  switch (preference.type) {
    case 'dashboard':
      return '/dashboard';
    case 'wishlists':
      return '/wishlists';
    case 'groups':
      return '/groups';
    case 'group':
      return preference.groupId ? `/groups/${preference.groupId}` : '/dashboard';
    default:
      return '/dashboard';
  }
}
