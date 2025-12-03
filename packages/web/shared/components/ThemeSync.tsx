'use client';

import { useEffect, useRef } from 'react';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { getCurrentTheme, setTheme, type Theme } from '@/lib/utils/theme';

/**
 * ThemeSync - Syncs user's theme preference from database to the app
 *
 * This component ensures the user's theme preference is applied on every page load,
 * even if they change it on another device or browser.
 */
export function ThemeSync() {
  const { data: session } = useSession();
  const { data: user } = trpc.user.me.useQuery(undefined, {
    enabled: !!session?.user, // Only fetch if authenticated
  });

  // Track if we've already synced to prevent infinite loops
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    // Only sync once when user data first loads and theme differs
    const currentTheme = getCurrentTheme();
    if (user?.themePreference && !hasSyncedRef.current && currentTheme !== user.themePreference) {
      setTheme(user.themePreference as Theme);
      hasSyncedRef.current = true;
    }
  }, [user?.themePreference]);

  // This component doesn't render anything
  return null;
}
