'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { Card, CardContent, Button, Text } from '@/shared/ui';
import { PageContainer } from '@/shared/components/PageContainer';
import { AppLayout } from '@/shared/components/AppLayout';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

type JoinStatus = 'loading' | 'joining' | 'success' | 'error' | 'no-token';

function InvitePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { data: session, status: sessionStatus } = useSession();
  const utils = trpc.useUtils();

  const [joinStatus, setJoinStatus] = useState<JoinStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [groupName, setGroupName] = useState<string>('');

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
      setJoinStatus('error');
      setErrorMessage(error.message || 'Failed to join group');
    },
  });

  useEffect(() => {
    // Wait for session to load
    if (sessionStatus === 'loading') return;

    // If not authenticated, redirect to sign in with callback
    if (sessionStatus === 'unauthenticated') {
      const callbackUrl = `/invite?token=${token}`;
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }

    // Check for token
    if (!token) {
      setJoinStatus('no-token');
      return;
    }

    // Attempt to join
    if (sessionStatus === 'authenticated' && joinStatus === 'loading') {
      setJoinStatus('joining');
      joinGroupMutation.mutate({ token });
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
                  <Button onClick={() => router.push('/groups')} className="btn-primary">
                    Go to Groups
                  </Button>
                </>
              )}

              {(joinStatus === 'loading' || joinStatus === 'joining') && (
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

export default function InvitePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <InvitePageContent />
    </Suspense>
  );
}
