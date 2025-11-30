'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Text, Input } from '@/shared/ui';
import { Loader2, CheckCircle, XCircle, Users, Gift, Lock, Mail } from 'lucide-react';
import { LogoWithCursor } from '@/shared/components/LogoWithCursor';

type AcceptStatus = 'loading' | 'validating' | 'show-consent' | 'accepting' | 'signing-in' | 'success' | 'error' | 'invalid';

function InviteAcceptPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const type = searchParams.get('type') as 'group' | 'wishlist' | null;
  const { data: session, status: sessionStatus } = useSession();

  const [acceptStatus, setAcceptStatus] = useState<AcceptStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [redirectTo, setRedirectTo] = useState<string>('');

  // Check if user has completed onboarding (only when authenticated)
  const { data: onboardingStatus, isLoading: isCheckingOnboarding } = trpc.onboarding.checkOnboardingStatus.useQuery(
    undefined,
    { enabled: sessionStatus === 'authenticated' }
  );

  // Redirect to onboarding if not completed, preserving the accept URL as the next destination
  useEffect(() => {
    if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) {
      const currentUrl = `/invite/accept?token=${token}&type=${type}`;
      router.replace(`/onboarding?next=${encodeURIComponent(currentUrl)}`);
    }
  }, [sessionStatus, onboardingStatus, token, type, router]);

  // Validate the invite token
  const { data: inviteData, error: validateError, isLoading: isValidating } = trpc.invite.validateInvite.useQuery(
    { token: token!, type: type! },
    {
      enabled: !!token && !!type && acceptStatus === 'loading',
      retry: false,
    }
  );

  // Accept invite mutation
  const acceptInviteMutation = trpc.invite.acceptInviteWithAutoAccount.useMutation({
    onSuccess: async (data) => {
      if (data.isNewAccount) {
        // New account created - need to sign in
        setAcceptStatus('signing-in');
        setRedirectTo(data.redirectTo);

        // Sign in with magic link (email-only, no password)
        // Since the account was just created and email is verified, we send a magic link
        try {
          const result = await signIn('resend', {
            email: data.email,
            redirect: false,
            callbackUrl: data.redirectTo,
          });

          if (result?.ok) {
            // Magic link sent - show success message
            setAcceptStatus('success');
            notifications.success('Check your email to complete sign in!');
          } else {
            // Fall back to showing the redirect link
            setAcceptStatus('success');
          }
        } catch {
          // Fall back to success state with manual sign-in needed
          setAcceptStatus('success');
        }
      } else {
        // Existing account - redirect directly
        setRedirectTo(data.redirectTo);
        setAcceptStatus('success');
        notifications.success(
          data.alreadyMember || data.alreadyCollaborator
            ? 'You already have access!'
            : 'Invite accepted successfully!'
        );
        setTimeout(() => {
          router.push(data.redirectTo);
        }, 1500);
      }
    },
    onError: (error) => {
      setAcceptStatus('error');
      setErrorMessage(error.message || 'Failed to accept invite');
    },
  });

  // Handle validation result
  useEffect(() => {
    // For authenticated users, wait for onboarding status to load
    if (sessionStatus === 'authenticated' && isCheckingOnboarding) return;

    // Don't proceed if user needs to complete onboarding (they'll be redirected by the other effect)
    if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) return;

    if (isValidating) {
      setAcceptStatus('validating');
      return;
    }

    if (validateError) {
      setAcceptStatus('invalid');
      setErrorMessage(validateError.message || 'Invalid or expired invite');
      return;
    }

    if (inviteData) {
      // Set default display name from suggested name or email
      if (inviteData.type === 'group' && inviteData.suggestedDisplayName) {
        setDisplayName(inviteData.suggestedDisplayName);
      } else if (inviteData.invitedEmail) {
        setDisplayName(inviteData.invitedEmail.split('@')[0]);
      }

      if (inviteData.accountExists) {
        // Account exists - check if user is signed in
        if (sessionStatus === 'authenticated') {
          // Signed in - check if email matches
          if (session?.user?.email?.toLowerCase() === inviteData.invitedEmail?.toLowerCase()) {
            // Email matches - accept directly
            setAcceptStatus('accepting');
            acceptInviteMutation.mutate({
              token: token!,
              type: type!,
            });
          } else {
            // Signed in as different user - show error
            setAcceptStatus('error');
            setErrorMessage(
              `This invite was sent to ${inviteData.invitedEmail}. Please sign in with that email address.`
            );
          }
        } else if (sessionStatus === 'unauthenticated') {
          // Not signed in - redirect to sign in
          const callbackUrl = `/invite/accept?token=${token}&type=${type}`;
          router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        }
        // sessionStatus === 'loading' - wait
      } else {
        // No account exists - show consent form for auto-account creation
        setAcceptStatus('show-consent');
      }
    }
  }, [inviteData, validateError, isValidating, sessionStatus, session, token, type, router, isCheckingOnboarding, onboardingStatus]);

  // Handle accepting invite with new account
  const handleAcceptWithNewAccount = () => {
    if (!privacyConsent) {
      notifications.error('Please accept the Privacy Policy and Terms of Service');
      return;
    }

    setAcceptStatus('accepting');
    acceptInviteMutation.mutate({
      token: token!,
      type: type!,
      privacyConsent: true,
      displayName: displayName.trim() || undefined,
    });
  };

  // Loading state - include onboarding status check for authenticated users
  if (
    acceptStatus === 'loading' ||
    acceptStatus === 'validating' ||
    sessionStatus === 'loading' ||
    (sessionStatus === 'authenticated' && isCheckingOnboarding)
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-16 w-16 animate-spin mx-auto text-primary mb-4" />
            <Text className="text-xl font-semibold mb-2">Validating Invite...</Text>
            <Text className="text-base-content/60">Please wait while we verify your invitation.</Text>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Don't render the main UI if user needs onboarding (they'll be redirected)
  if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-16 w-16 animate-spin mx-auto text-primary mb-4" />
            <Text className="text-xl font-semibold mb-2">Redirecting to setup...</Text>
            <Text className="text-base-content/60">Please complete your account setup first.</Text>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Invalid invite
  if (acceptStatus === 'invalid' || !token || !type) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <XCircle className="h-16 w-16 mx-auto text-error mb-4" />
            <Text className="text-xl font-semibold mb-2">Invalid Invite</Text>
            <Text className="text-base-content/60 mb-6">
              {errorMessage || 'This invite link is invalid or has expired.'}
            </Text>
            <Button onClick={() => router.push('/')} className="btn-primary">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show consent form for new account
  if (acceptStatus === 'show-consent' && inviteData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-base-100 to-base-200/20 p-4">
        <div className="w-full max-w-lg">
          {/* Branding */}
          <div className="flex justify-center mb-6">
            <LogoWithCursor />
          </div>

          <Card>
            <CardHeader className="pb-2 items-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                {inviteData.type === 'group' ? (
                  <Users className="h-8 w-8 text-primary" />
                ) : (
                  <Gift className="h-8 w-8 text-primary" />
                )}
              </div>
              <CardTitle className="text-2xl">You're Invited!</CardTitle>
              <CardDescription className="text-base">
                <span className="font-medium text-base-content">{inviteData.inviterName}</span> invited you to{' '}
                {inviteData.type === 'group' ? (
                  <>
                    join <span className="font-medium text-base-content">{inviteData.groupName}</span>
                  </>
                ) : (
                  <>
                    collaborate on <span className="font-medium text-base-content">{inviteData.wishlistName}</span>
                  </>
                )}
              </CardDescription>
            </CardHeader>
          <CardContent className="space-y-6">
            {/* Features preview */}
            <div className="space-y-3 py-4 border-y border-base-300">
              <div className="flex gap-3 items-start">
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10 shrink-0">
                  <Gift className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <Text className="font-medium text-sm">Create & Share Wishlists</Text>
                  <Text className="text-xs text-base-content/60">
                    Make wishlists for any occasion
                  </Text>
                </div>
              </div>
              <div className="flex gap-3 items-start">
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-secondary/10 shrink-0">
                  <Users className="h-4 w-4 text-secondary" />
                </div>
                <div>
                  <Text className="font-medium text-sm">Coordinate Gift-Giving</Text>
                  <Text className="text-xs text-base-content/60">
                    "Dib" items to avoid duplicate gifts
                  </Text>
                </div>
              </div>
              <div className="flex gap-3 items-start">
                <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-accent/10 shrink-0">
                  <Lock className="h-4 w-4 text-accent" />
                </div>
                <div>
                  <Text className="font-medium text-sm">Private & Secure</Text>
                  <Text className="text-xs text-base-content/60">
                    Your information stays private
                  </Text>
                </div>
              </div>
            </div>

            {/* Account creation form */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Your Email</label>
                <div className="flex items-center gap-2 px-3 py-2 bg-base-200 rounded-lg">
                  <Mail className="h-4 w-4 text-base-content/50" />
                  <Text className="text-sm">{inviteData.invitedEmail}</Text>
                </div>
                <Text className="text-xs text-base-content/50 mt-1">
                  This is the email the invite was sent to
                </Text>
              </div>

              <div>
                <label htmlFor="displayName" className="text-sm font-medium mb-1.5 block">
                  Display Name
                </label>
                <Input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How should we call you?"
                  maxLength={50}
                />
                <Text className="text-xs text-base-content/50 mt-1">
                  {inviteData.type === 'group' && inviteData.suggestedDisplayName ? (
                    <>Suggested by {inviteData.inviterName} • You can change this anytime</>
                  ) : (
                    <>You can change this later in settings</>
                  )}
                </Text>
              </div>
            </div>

            {/* Consent checkboxes */}
            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary mt-0.5"
                  checked={privacyConsent}
                  onChange={(e) => setPrivacyConsent(e.target.checked)}
                />
                <span className="text-sm">
                  I have read and agree to the{' '}
                  <Link href="/privacy" target="_blank" className="link link-primary">
                    Privacy Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/terms" target="_blank" className="link link-primary">
                    Terms of Service
                  </Link>
                  . <span className="text-error">*</span>
                </span>
              </label>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={handleAcceptWithNewAccount}
                className="btn-primary w-full"
                disabled={!privacyConsent}
              >
                Accept Invite & Create Account
              </Button>
              <Text className="text-xs text-center text-base-content/50">
                By accepting, we'll create a free account for you using {inviteData.invitedEmail}
              </Text>
            </div>
          </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Accepting state
  if (acceptStatus === 'accepting' || acceptStatus === 'signing-in') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="h-16 w-16 animate-spin mx-auto text-primary mb-4" />
            <Text className="text-xl font-semibold mb-2">
              {acceptStatus === 'signing-in' ? 'Setting Up Your Account...' : 'Accepting Invite...'}
            </Text>
            <Text className="text-base-content/60">
              {acceptStatus === 'signing-in'
                ? 'Almost there! Preparing your account...'
                : 'Please wait while we process your invitation.'}
            </Text>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success state
  if (acceptStatus === 'success') {
    const isNewAccount = inviteData && !inviteData.accountExists;

    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-16 w-16 mx-auto text-success mb-4" />
            <Text className="text-xl font-semibold mb-2">
              {isNewAccount ? 'Account Created!' : 'Welcome!'}
            </Text>
            <Text className="text-base-content/60 mb-4">
              {isNewAccount ? (
                <>
                  We've sent a sign-in link to <span className="font-medium">{inviteData?.invitedEmail}</span>.
                  <br />
                  Check your email to complete the setup.
                </>
              ) : (
                <>You've successfully joined. Redirecting you now...</>
              )}
            </Text>
            {isNewAccount && (
              <div className="space-y-3 pt-4">
                <Button onClick={() => router.push('/auth/signin')} className="btn-primary w-full">
                  Go to Sign In
                </Button>
                <Text className="text-xs text-base-content/50">
                  Didn't receive the email? Check your spam folder or try signing in.
                </Text>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (acceptStatus === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <XCircle className="h-16 w-16 mx-auto text-error mb-4" />
            <Text className="text-xl font-semibold mb-2">Unable to Accept Invite</Text>
            <Text className="text-base-content/60 mb-6">{errorMessage}</Text>
            <div className="flex flex-col gap-2">
              <Button onClick={() => router.push('/auth/signin')} className="btn-primary">
                Sign In
              </Button>
              <Button onClick={() => router.push('/')} className="btn-ghost">
                Go to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Fallback
  return null;
}

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-base-100">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
        <Text className="mt-4 text-base-content/60">Loading...</Text>
      </div>
    </div>
  );
}

export default function InviteAcceptPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <InviteAcceptPageContent />
    </Suspense>
  );
}
