'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useHomePageUrl } from '@/shared/hooks/useHomePageUrl';

function LoadingSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );
}

/**
 * Post-sign-in redirect page content.
 * If a callbackUrl is provided, redirects there.
 * Otherwise, checks the user's home page preference and redirects accordingly.
 */
function AuthRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const homePageUrl = useHomePageUrl();

  // Check for callback URL from query params (intended destination before sign-in)
  const callbackUrl = searchParams.get('callbackUrl');

  useEffect(() => {
    // Small delay to ensure the session is fully established
    const timer = setTimeout(() => {
      // If we have a callback URL, use it; otherwise fall back to home page preference
      const destination = callbackUrl || homePageUrl;
      router.replace(destination);
    }, 100);

    return () => clearTimeout(timer);
  }, [router, homePageUrl, callbackUrl]);

  return <LoadingSpinner />;
}

export default function AuthRedirectPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <AuthRedirectContent />
    </Suspense>
  );
}
