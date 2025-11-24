'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signIn, signOut } from 'next-auth/react';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { AuthShell } from '@/shared/components/auth/AuthShell';
import { trpc } from '@/lib/trpc/client';
import { AlertTriangle, CheckCircle, Loader2, Mail } from 'lucide-react';
import { Input } from '@/shared/ui/input';

export default function AccountScheduledDeletionPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // For magic link sign in to cancel
  const [email, setEmail] = useState('');
  const [isSendingLink, setIsSendingLink] = useState(false);
  const [linkSent, setLinkSent] = useState(false);

  const cancelDeletion = trpc.user.cancelAccountDeletion.useMutation({
    onSuccess: async () => {
      setCancelled(true);
      // Sign out after cancelling so they can sign in fresh
      await signOut({ redirect: false });
    },
    onError: (err) => {
      setError(err.message || 'Failed to cancel deletion. Please try again.');
      setIsCancelling(false);
    },
  });

  // If user is authenticated, show the cancel button
  const isAuthenticated = status === 'authenticated' && session?.user;

  // Auto-cancel if user came here authenticated (e.g., from sign-in redirect)
  useEffect(() => {
    // Only auto-trigger if the user explicitly landed here authenticated
    // We don't auto-cancel, we let them choose
  }, []);

  const handleCancelDeletion = async () => {
    setIsCancelling(true);
    setError(null);
    cancelDeletion.mutate();
  };

  const handleSendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSendingLink(true);
    setError(null);

    try {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl: '/auth/account-scheduled-deletion',
      });

      if (result?.ok) {
        setLinkSent(true);
      } else {
        setError('Failed to send magic link. Please try again.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsSendingLink(false);
    }
  };

  const cardClasses = 'w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl';

  // Success state after cancellation
  if (cancelled) {
    return (
      <AuthShell>
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">Account Restored!</CardTitle>
            <CardDescription className="text-center">
              Your account deletion has been cancelled successfully.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-base-content/70 text-sm">
              Welcome back! Your account and all your data are safe.
            </p>
            <Button
              className="w-full"
              onClick={() => router.push('/auth/signin')}
            >
              Sign In
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Magic link sent state
  if (linkSent) {
    return (
      <AuthShell>
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Mail className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">Check your email</CardTitle>
            <CardDescription className="text-center">
              We sent a link to <strong className="text-base-content">{email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-base-content/70 text-sm">
              Click the link in the email to sign in and cancel your account deletion.
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setLinkSent(false);
                setEmail('');
              }}
            >
              Use a different email
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Loading state
  if (status === 'loading') {
    return (
      <AuthShell>
        <Card className={cardClasses}>
          <CardContent className="py-12 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-base-content/50" />
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <Card className={cardClasses}>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-warning/20">
            <AlertTriangle className="h-8 w-8 text-warning" />
          </div>
          <CardTitle className="justify-center">Account Scheduled for Deletion</CardTitle>
          <CardDescription className="text-center">
            {isAuthenticated
              ? 'You can cancel the deletion request below.'
              : 'Sign in to cancel the deletion request.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="alert alert-error">
              <span className="text-sm">{error}</span>
            </div>
          )}

          <div className="bg-base-200/50 rounded-lg p-4 text-sm text-base-content/80">
            <p className="mb-2">
              Your account is scheduled for permanent deletion. During the 7-day grace period,
              you can cancel this request and restore your account.
            </p>
            <p>
              If you don&apos;t cancel, your account and all associated data will be
              permanently deleted.
            </p>
          </div>

          {isAuthenticated ? (
            // User is authenticated - show cancel button
            <div className="space-y-3">
              <Button
                className="w-full"
                onClick={handleCancelDeletion}
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  'Cancel Deletion & Keep My Account'
                )}
              </Button>

              <Button
                variant="ghost"
                className="w-full text-base-content/60"
                onClick={() => signOut({ callbackUrl: '/' })}
              >
                Keep Deletion Scheduled
              </Button>
            </div>
          ) : (
            // User is not authenticated - show sign in form
            <form onSubmit={handleSendMagicLink} className="space-y-4">
              <div>
                <label htmlFor="email" className="text-sm font-medium">
                  Enter your email to sign in and cancel deletion
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isSendingLink}
                  className="mt-1"
                  autoFocus
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={isSendingLink || !email}
              >
                {isSendingLink ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Sign In Link'
                )}
              </Button>
              <p className="text-center text-xs text-base-content/50">
                We&apos;ll send you a magic link to sign in and cancel the deletion.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
