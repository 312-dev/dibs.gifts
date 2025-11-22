'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useHomePageUrl } from '@/shared/hooks/useHomePageUrl';

/**
 * Post-sign-in redirect page.
 * Checks the user's home page preference and redirects accordingly.
 */
export default function AuthRedirectPage() {
  const router = useRouter();
  const homePageUrl = useHomePageUrl();

  useEffect(() => {
    // Small delay to ensure the session is fully established
    const timer = setTimeout(() => {
      router.replace(homePageUrl);
    }, 100);

    return () => clearTimeout(timer);
  }, [router, homePageUrl]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );
}
