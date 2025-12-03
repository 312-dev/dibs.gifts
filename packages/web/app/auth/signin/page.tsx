'use client';

import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import Link from 'next/link';
import { Mail, Loader2, CheckCircle } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';
import { useIsStandalone } from '@/shared/hooks/useIsStandalone';

type AuthMode = 'magic-link' | 'password';

const POLL_INTERVAL_MS = 3000; // Poll every 3 seconds
const POLL_TIMEOUT_MS = 10 * 60 * 1000; // Stop polling after 10 minutes

function generateUUID(): string {
  return crypto.randomUUID();
}

function SignInPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { update: updateSession } = useSession();
  const isStandalone = useIsStandalone();

  // Get the callback URL from query params (e.g., from invite flow)
  const callbackUrlParam = searchParams.get('callbackUrl');
  const [authMode, setAuthMode] = useState<AuthMode>('magic-link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // PWA polling state
  const [authSessionId, setAuthSessionId] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [pollExpired, setPollExpired] = useState(false);
  const [authCompleted, setAuthCompleted] = useState(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Scroll card into view on mobile when form state changes
  useEffect(() => {
    if (sent && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [sent]);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    };
  }, []);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const checkAuthStatus = useCallback(async (sessionId: string) => {
    try {
      const res = await fetch(`/api/auth/magic-link-status?id=${sessionId}`);
      if (!res.ok) return;

      const data = await res.json();

      if (data.status === 'completed') {
        stopPolling();
        setAuthCompleted(true);
        // Refresh the session to pick up the new auth state
        await updateSession();
        // Small delay to show success state
        setTimeout(() => {
          // Preserve callback URL if provided, otherwise use auth/redirect for home page preference
          if (callbackUrlParam) {
            router.push(callbackUrlParam);
          } else {
            router.push('/auth/redirect');
          }
        }, 1000);
      } else if (data.status === 'expired') {
        stopPolling();
        setPollExpired(true);
      }
    } catch (err) {
      console.error('Error checking auth status:', err);
    }
  }, [stopPolling, updateSession, router]);

  const startPolling = useCallback((sessionId: string) => {
    setIsPolling(true);
    setPollExpired(false);

    // Start polling interval
    pollIntervalRef.current = setInterval(() => {
      checkAuthStatus(sessionId);
    }, POLL_INTERVAL_MS);

    // Set timeout to stop polling after 10 minutes
    pollTimeoutRef.current = setTimeout(() => {
      stopPolling();
      setPollExpired(true);
    }, POLL_TIMEOUT_MS);
  }, [checkAuthStatus, stopPolling]);

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setPollExpired(false);

    try {
      // Use callback URL from query params if available, otherwise default to /dashboard
      let callbackUrl = callbackUrlParam || '/dashboard';
      let newAuthSessionId: string | null = null;

      // If in PWA standalone mode, create a magic link session for polling
      if (isStandalone) {
        newAuthSessionId = generateUUID();

        // Register the session with the server
        const registerRes = await fetch('/api/auth/magic-link-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, authSessionId: newAuthSessionId }),
        });

        if (!registerRes.ok) {
          const data = await registerRes.json();
          throw new Error(data.error || 'Failed to register session');
        }

        // Include authSessionId in the callback URL (preserve original callback if present)
        const baseCallbackUrl = callbackUrlParam || '/dashboard';
        const separator = baseCallbackUrl.includes('?') ? '&' : '?';
        callbackUrl = `${baseCallbackUrl}${separator}authSessionId=${newAuthSessionId}`;
        setAuthSessionId(newAuthSessionId);
      }

      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl,
      });

      if (result?.ok) {
        setSent(true);
        // Start polling if in PWA mode
        if (isStandalone && newAuthSessionId) {
          startPolling(newAuthSessionId);
        }
      } else {
        setError('Failed to send magic link. Please try again.');
      }
    } catch (err) {
      console.error('Sign in error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendMagicLink = async (e: React.MouseEvent) => {
    e.preventDefault();
    stopPolling();
    setPollExpired(false);
    setAuthCompleted(false);
    setAuthSessionId(null);
    await handleMagicLinkSubmit(e as unknown as React.FormEvent);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Use callback URL from query params if available
      const callbackUrl = callbackUrlParam || '/dashboard';

      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError('Invalid email or password. Make sure you have set up a password for your account.');
      } else if (result?.ok) {
        // If we have a callback URL, redirect there; otherwise use auth/redirect for home page preference
        if (callbackUrlParam) {
          router.push(callbackUrlParam);
        } else {
          router.push('/auth/redirect');
        }
      } else {
        setError('Sign in failed. Please try again.');
      }
    } catch (err) {
      console.error('Sign in error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const cardClasses = 'w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl';

  // Success state - auth completed via polling (PWA mode)
  if (authCompleted) {
    return (
      <AuthShell>
        <Card ref={cardRef} className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">You&apos;re signed in!</CardTitle>
            <CardDescription className="text-center">Redirecting...</CardDescription>
          </CardHeader>
        </Card>
      </AuthShell>
    );
  }

  // Success state after magic link sent
  if (sent) {
    return (
      <AuthShell>
        <Card ref={cardRef} className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Mail className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">Check your email</CardTitle>
            <CardDescription className="text-center">
              We sent a magic link to <strong className="text-base-content">{email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            {isStandalone && isPolling && (
              <div className="flex items-center justify-center gap-2 text-base-content/70 text-sm">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Waiting for you to sign in...</span>
              </div>
            )}
            {pollExpired && (
              <div className="alert alert-warning text-sm">
                <span>The link has expired. Please request a new one.</span>
              </div>
            )}
            <p className="text-base-content/70 text-sm">
              Click the link in the email to sign in. The link will expire in 24 hours.
            </p>
            <div className="divider text-xs text-base-content/50">Didn&apos;t receive it?</div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                stopPolling();
                setSent(false);
                setError(null);
                setAuthSessionId(null);
                setPollExpired(false);
              }}
            >
              Try again with a different email
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={handleResendMagicLink}
              disabled={isLoading}
            >
              {isLoading ? 'Sending...' : 'Resend magic link'}
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  const formCard = (
    <Card className={cardClasses}>
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to keep planning with your group</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="alert alert-error mb-4">
            <span className="text-sm">{error}</span>
          </div>
        )}

        {authMode === 'magic-link' ? (
          <form onSubmit={handleMagicLinkSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="email"
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || !email}>
              {isLoading ? 'Sending...' : 'Send Magic Link'}
            </Button>
            <p className="text-base-content/70 text-xs sm:text-sm text-center">
              No password needed. New here?{' '}
              <Link href="/" className="link link-primary">
                Start your first wishlist
              </Link>
            </p>
            <div className="text-center text-xs sm:text-sm text-base-content/60">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                }}
                className="link link-primary"
              >
                Use password instead
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="email-password" className="text-sm font-medium">
                Email address
              </label>
              <Input
                id="email-password"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="email"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || !email || !password}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
            <div className="flex justify-center gap-3 text-xs sm:text-sm">
              <Link href="/auth/forgot-password" className="text-primary hover:underline">
                Forgot password?
              </Link>
              <span className="text-base-content/40">·</span>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('magic-link');
                  setError(null);
                }}
                className="link link-primary"
              >
                Use magic link
              </button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );

  return <AuthShell>{formCard}</AuthShell>;
}

function LoadingFallback() {
  return (
    <AuthShell>
      <Card className="w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-base-200">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
          <CardTitle className="justify-center">Loading...</CardTitle>
        </CardHeader>
      </Card>
    </AuthShell>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SignInPageContent />
    </Suspense>
  );
}
