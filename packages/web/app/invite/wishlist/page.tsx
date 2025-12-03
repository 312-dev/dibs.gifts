'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { Card, CardContent, Button, Text } from '@/shared/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { AppLayout } from '@/shared/components/AppLayout';
import { Loader2, CheckCircle, XCircle, Users } from 'lucide-react';
import { isValidInviteToken } from '@/lib/utils/invite-tokens';

type JoinStatus = 'loading' | 'checking-invite' | 'joining' | 'success' | 'error' | 'no-token';

function WishlistInvitePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { data: session, status: sessionStatus } = useSession();
  const utils = trpc.useUtils();

  const [joinStatus, setJoinStatus] = useState<JoinStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [wishlistId, setWishlistId] = useState<string>('');

  // Check invite to determine if we should use the new auto-account flow
  const { data: inviteValidation, error: validationError } = trpc.invite.validateInvite.useQuery(
    { token: token!, type: 'wishlist' },
    {
      enabled: !!token && isValidInviteToken(token) && joinStatus === 'checking-invite',
      retry: false,
    }
  );

  const acceptInviteMutation = trpc.wishlistCollaborator.acceptInvite.useMutation({
    onSuccess: (data) => {
      setWishlistId(data.wishlistId);
      setJoinStatus('success');
      notifications.success('You are now a collaborator!');
      // Invalidate queries so dashboard updates
      utils.wishlistCollaborator.listPendingInvitesForUser.invalidate();
      utils.wishlist.getById.invalidate({ id: data.wishlistId });
      // Redirect to the wishlist page after a brief delay
      setTimeout(() => {
        router.push(`/wishlists/${data.wishlistId}`);
      }, 1500);
    },
    onError: (error) => {
      setJoinStatus('error');
      setErrorMessage(error.message || 'Failed to accept invite');
    },
  });

  // Handle invite validation - redirect to new flow if no account exists
  useEffect(() => {
    if (inviteValidation) {
      if (!inviteValidation.accountExists) {
        // No account exists - redirect to new accept flow with auto-account creation
        router.replace(`/invite/accept?token=${token}&type=wishlist`);
        return;
      }
      // Account exists - continue with normal flow if authenticated
      if (sessionStatus === 'authenticated' && joinStatus === 'checking-invite') {
        // Verify email matches
        if (session?.user?.email?.toLowerCase() === inviteValidation.invitedEmail?.toLowerCase()) {
          setJoinStatus('joining');
          acceptInviteMutation.mutate({ token: token! });
        } else {
          setJoinStatus('error');
          setErrorMessage(
            `This invite was sent to ${inviteValidation.invitedEmail}. Please sign in with that email address.`
          );
        }
      } else if (sessionStatus === 'unauthenticated') {
        // Need to sign in
        const callbackUrl = `/invite/wishlist?token=${token}`;
        router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      }
    }
    if (validationError) {
      setJoinStatus('error');
      setErrorMessage(validationError.message || 'Invalid or expired invite');
    }
  }, [inviteValidation, validationError, token, router, sessionStatus, session, joinStatus]);

  useEffect(() => {
    // Wait for session to load
    if (sessionStatus === 'loading') return;

    // Check for token
    if (!token) {
      setJoinStatus('no-token');
      return;
    }

    // Validate token format
    if (!isValidInviteToken(token)) {
      setJoinStatus('error');
      setErrorMessage('Invalid invite token format');
      return;
    }

    // Check the invite first (to handle auto-account creation for new users)
    if (joinStatus === 'loading') {
      setJoinStatus('checking-invite');
    }
  }, [sessionStatus, token, joinStatus]);

  // Show loading while session is loading
  if (sessionStatus === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-100">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
          <Text className="mt-4 text-base-content/60">Loading...</Text>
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
                  <Button onClick={() => router.push('/wishlists')} className="btn-primary">
                    Go to Wishlists
                  </Button>
                </>
              )}

              {(joinStatus === 'loading' || joinStatus === 'checking-invite' || joinStatus === 'joining') && (
                <>
                  <Loader2 className="h-16 w-16 animate-spin mx-auto text-secondary mb-4" />
                  <Text className="text-xl font-semibold mb-2">Accepting Invitation...</Text>
                  <Text className="text-base-content/60">
                    Please wait while we add you as a collaborator.
                  </Text>
                </>
              )}

              {joinStatus === 'success' && (
                <>
                  <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-success/10 flex items-center justify-center">
                    <Users className="h-8 w-8 text-success" />
                  </div>
                  <Text className="text-xl font-semibold mb-2">You're In!</Text>
                  <Text className="text-base-content/60 mb-2">
                    You can now add, edit, and organize items on this wishlist.
                  </Text>
                  <Text className="text-sm text-base-content/40">
                    Redirecting you to the wishlist...
                  </Text>
                </>
              )}

              {joinStatus === 'error' && (
                <>
                  <XCircle className="h-16 w-16 mx-auto text-error mb-4" />
                  <Text className="text-xl font-semibold mb-2">Unable to Join</Text>
                  <Text className="text-base-content/60 mb-6">{errorMessage}</Text>
                  <div className="flex flex-col gap-2">
                    <Button onClick={() => router.push('/wishlists')} className="btn-primary">
                      Go to Wishlists
                    </Button>
                    <Button
                      onClick={() => {
                        setJoinStatus('loading');
                        setErrorMessage('');
                      }}
                      className="btn-ghost"
                    >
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

export default function WishlistInvitePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <WishlistInvitePageContent />
    </Suspense>
  );
}
