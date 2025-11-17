'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';

/**
 * ThemeSync - Syncs user's theme preference from database to next-themes
 *
 * This component ensures the user's theme preference is applied on every page load,
 * even if they change it on another device or browser.
 */
export function ThemeSync() {
  const { theme, setTheme } = useTheme();
  const { data: session } = useSession();
  const { data: user } = trpc.user.me.useQuery(undefined, {
    enabled: !!session?.user, // Only fetch if authenticated
  });

  // Track if we've already synced to prevent infinite loops
  const hasSyncedRef = useRef(false);

  useEffect(() => {
    // Only sync once when user data first loads and theme differs
    if (user?.themePreference && !hasSyncedRef.current && theme !== user.themePreference) {
      setTheme(user.themePreference);
      hasSyncedRef.current = true;
    }
  }, [user?.themePreference, theme, setTheme]);

  // This component doesn't render anything
  return null;
}
