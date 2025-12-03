'use client';

import { Suspense, useEffect, useState, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { Card, CardContent, Button, Text } from '@/shared/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { AppLayout } from '@/shared/components/AppLayout';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { isValidInviteToken } from '@/lib/utils/invite-tokens';

type JoinStatus = 'loading' | 'checking-invite-type' | 'joining' | 'success' | 'error' | 'no-token';

function InvitePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const code = searchParams.get('code');
  const { data: session, status: sessionStatus } = useSession();
  const utils = trpc.useUtils();

  const [joinStatus, setJoinStatus] = useState<JoinStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [groupName, setGroupName] = useState<string>('');

  // Track if we've already initiated a join to prevent double-calls
  const joinInitiatedRef = useRef(false);

  // Check if user has completed onboarding (only when authenticated)
  const { data: onboardingStatus, isLoading: isCheckingOnboarding } = trpc.onboarding.checkOnboardingStatus.useQuery(
    undefined,
    { enabled: sessionStatus === 'authenticated' }
  );

  // Redirect to onboarding if not completed, preserving the invite URL as the next destination
  useEffect(() => {
    if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) {
      const currentUrl = token ? `/invite?token=${token}` : `/invite?code=${code}`;
      router.replace(`/onboarding?next=${encodeURIComponent(currentUrl)}`);
    }
  }, [sessionStatus, onboardingStatus, token, code, router]);

  // For UNAUTHENTICATED users with tokens: check if EMAIL type (supports auto-account creation)
  // This query is NOT needed for authenticated users - they go directly to joinGroup
  const { data: inviteValidation, error: validationError } = trpc.invite.validateInvite.useQuery(
    { token: token!, type: 'group' },
    {
      enabled: !!token && isValidInviteToken(token) && sessionStatus === 'unauthenticated' && joinStatus === 'checking-invite-type',
      retry: false,
    }
  );

  const joinGroupMutation = trpc.group.joinGroup.useMutation({
    onSuccess: (data) => {
      setGroupName(data.group.name);
      setJoinStatus('success');
      notifications.success(`You've joined ${data.group.name}!`);
      // Invalidate notification queries so dashboard updates
      utils.notification.getUnreadCount.invalidate();
      utils.notification.getRecentActivity.invalidate();
      utils.notification.list.invalidate();
      utils.group.listPendingInvitesForUser.invalidate();
      utils.group.list.invalidate();
      // Redirect to the group page after a brief delay
      setTimeout(() => {
        router.push(`/groups/${data.group.id}`);
      }, 1500);
    },
    onError: (error) => {
      joinInitiatedRef.current = false; // Allow retry
      setJoinStatus('error');
      setErrorMessage(error.message || 'Failed to join group');
    },
  });

  // Handle unauthenticated users: determine if EMAIL type (auto-account) or LINK type (sign in)
  useEffect(() => {
    if (sessionStatus !== 'unauthenticated') return;
    if (joinStatus !== 'checking-invite-type') return;

    if (inviteValidation) {
      // This is an EMAIL-type invite - redirect to the accept flow for auto-account creation
      router.replace(`/invite/accept?token=${token}&type=group`);
      return;
    }

    if (validationError) {
      // Not an EMAIL-type invite (LINK type) or invalid - redirect to sign in
      const callbackUrl = `/invite?token=${token}`;
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
    }
  }, [inviteValidation, validationError, token, router, sessionStatus, joinStatus]);

  // Main effect: handle invite flow based on session status
  useEffect(() => {
    // Wait for session to load
    if (sessionStatus === 'loading') return;

    // For authenticated users, wait for onboarding status to load
    if (sessionStatus === 'authenticated' && isCheckingOnboarding) return;

    // Don't proceed if user needs to complete onboarding (they'll be redirected by the other effect)
    if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) return;

    // Check for token or code
    if (!token && !code) {
      setJoinStatus('no-token');
      return;
    }

    // === AUTHENTICATED USERS ===
    // For authenticated users, call joinGroup directly - backend handles both LINK and EMAIL types
    if (sessionStatus === 'authenticated') {
      if (joinStatus === 'loading' && !joinInitiatedRef.current) {
        joinInitiatedRef.current = true;
        setJoinStatus('joining');

        if (code && !token) {
          joinGroupMutation.mutate({ code });
        } else if (token) {
          joinGroupMutation.mutate({ token });
        }
      }
      return;
    }

    // === UNAUTHENTICATED USERS ===
    if (sessionStatus === 'unauthenticated') {
      // For codes, always require sign in (codes can't be EMAIL type)
      if (code && !token) {
        const callbackUrl = `/invite?code=${code}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }

      // For tokens, check if it's an EMAIL type (supports auto-account creation)
      if (token && isValidInviteToken(token) && joinStatus === 'loading') {
        setJoinStatus('checking-invite-type');
        return;
      }

      // Invalid token format - redirect to sign in (will fail with proper error after)
      if (token && joinStatus === 'loading') {
        const callbackUrl = `/invite?token=${token}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      }
    }
  }, [sessionStatus, token, code, joinStatus, isCheckingOnboarding, onboardingStatus, joinGroupMutation, router]);

  // Handle retry button
  const handleRetry = () => {
    joinInitiatedRef.current = false;
    setJoinStatus('loading');
    setErrorMessage('');
  };

  // Show loading while session or onboarding status is loading
  if (sessionStatus === 'loading' || (sessionStatus === 'authenticated' && isCheckingOnboarding)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <Text className="mt-4 text-base-content/60">Loading...</Text>
        </div>
      </div>
    );
  }

  // Don't render the main UI if user needs onboarding (they'll be redirected)
  if (sessionStatus === 'authenticated' && onboardingStatus && !onboardingStatus.hasCompletedOnboarding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <Text className="mt-4 text-base-content/60">Redirecting to setup...</Text>
        </div>
      </div>
    );
  }

  return (
    <AppLayout user={{ name: session?.user?.name, email: session?.user?.email }}>
      <PageContainer size="sm">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              {joinStatus === 'no-token' && (
                <>
                  <XCircle className="h-16 w-16 mx-auto text-error mb-4" />
                  <Text className="text-xl font-semibold mb-2">Invalid Invite Link</Text>
                  <Text className="text-base-content/60 mb-6">
                    This invite link is missing the required token.
                  </Text>
                  <Button onClick={() => router.push('/groups')} className="btn-primary">
                    Go to Groups
                  </Button>
                </>
              )}

              {(joinStatus === 'loading' || joinStatus === 'checking-invite-type' || joinStatus === 'joining') && (
                <>
                  <Loader2 className="h-16 w-16 animate-spin mx-auto text-primary mb-4" />
                  <Text className="text-xl font-semibold mb-2">Joining Group...</Text>
                  <Text className="text-base-content/60">
                    Please wait while we add you to the group.
                  </Text>
                </>
              )}

              {joinStatus === 'success' && (
                <>
                  <CheckCircle className="h-16 w-16 mx-auto text-success mb-4" />
                  <Text className="text-xl font-semibold mb-2">Welcome!</Text>
                  <Text className="text-base-content/60 mb-2">
                    You've successfully joined <span className="font-medium">{groupName}</span>
                  </Text>
                  <Text className="text-sm text-base-content/40">
                    Redirecting you to the group...
                  </Text>
                </>
              )}

              {joinStatus === 'error' && (
                <>
                  <XCircle className="h-16 w-16 mx-auto text-error mb-4" />
                  <Text className="text-xl font-semibold mb-2">Unable to Join</Text>
                  <Text className="text-base-content/60 mb-6">{errorMessage}</Text>
                  <div className="flex flex-col gap-2">
                    <Button onClick={() => router.push('/groups')} className="btn-primary">
                      Go to Groups
                    </Button>
                    <Button onClick={handleRetry} className="btn-ghost">
                      Try Again
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AppLayout>
  );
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

export default function InvitePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <InvitePageContent />
    </Suspense>
  );
}
