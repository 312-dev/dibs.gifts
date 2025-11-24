'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';

type AuthMode = 'magic-link' | 'password';

export default function SignInPage() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>('magic-link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMagicLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl: '/dashboard',
      });

      if (result?.ok) {
        setSent(true);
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

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl: '/dashboard',
      });

      if (result?.error) {
        // NextAuth returns error in result.error for credentials provider
        setError('Invalid email or password. Make sure you have set up a password for your account.');
      } else if (result?.ok) {
        router.push('/auth/redirect');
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

  // Success state after magic link sent
  if (sent) {
    return (
      <AuthShell>
        <Card className={cardClasses}>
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
            <p className="text-base-content/70 text-sm">
              Click the link in the email to sign in. The link will expire in 24 hours.
            </p>
            <div className="divider text-xs text-base-content/50">Didn&apos;t receive it?</div>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setSent(false);
                setError(null);
              }}
            >
              Try again with a different email
            </Button>
            <Button
              variant="ghost"
              className="w-full"
              onClick={(e) => handleMagicLinkSubmit(e as unknown as React.FormEvent)}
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
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                }}
                className="text-primary text-xs hover:underline"
              >
                Use password instead
              </button>
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || !email}>
              {isLoading ? 'Sending...' : 'Send Magic Link'}
            </Button>
            <p className="text-base-content/70 text-sm text-center">
              Need an account or signing in again? Enter your email once and we&apos;ll send the right link—no password required. New here?{' '}
              <Link href="/" className="link link-primary">
                Start your first wishlist
              </Link>
              .
            </p>
            <div className="text-center text-sm text-base-content/60">
              Prefer passwords?{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  setError(null);
                }}
                className="link link-primary"
              >
                Switch to password sign in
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
              <button
                type="button"
                onClick={() => {
                  setAuthMode('magic-link');
                  setError(null);
                }}
                className="text-primary text-xs hover:underline"
              >
                Use magic link instead
              </button>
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
            <div className="text-center text-sm">
              <Link href="/auth/forgot-password" className="text-primary hover:underline">
                Forgot your password?
              </Link>
            </div>
            <p className="text-base-content/60 text-center text-sm">
              Need an account or prefer the magic link again? Enter your email above and we&apos;ll send you one instantly.{' '}
              <Link href="/" className="link link-primary">
                Start your first wishlist
              </Link>
              .
            </p>
            <div className="text-center text-sm text-base-content/60">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('magic-link');
                  setError(null);
                }}
                className="link link-primary"
              >
                Back to email link
              </button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );

  return <AuthShell>{formCard}</AuthShell>;
}
