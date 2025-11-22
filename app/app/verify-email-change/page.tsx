'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent, Button } from '@/shared/ui';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';

type VerificationStatus = 'loading' | 'success' | 'error';

function VerifyEmailChangeContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState<VerificationStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [newEmail, setNewEmail] = useState('');

  const verifyMutation = trpc.user.verifyEmailChange.useMutation({
    onSuccess: (data) => {
      setStatus('success');
      setNewEmail(data.newEmail);
    },
    onError: (error) => {
      setStatus('error');
      setErrorMessage(error.message);
    },
  });

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage('No verification token provided');
      return;
    }

    verifyMutation.mutate({ token });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <Card className="w-full max-w-md">
      <CardContent className="pt-6">
        {status === 'loading' && (
          <div className="text-center py-8">
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-base-content mb-2">
              Verifying your email...
            </h2>
            <p className="text-base-content/60">Please wait while we verify your new email address.</p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center py-8">
            <div className="bg-success/10 rounded-full p-4 w-fit mx-auto mb-4">
              <CheckCircle className="h-12 w-12 text-success" />
            </div>
            <h2 className="text-xl font-semibold text-base-content mb-2">
              Email Changed Successfully
            </h2>
            <p className="text-base-content/60 mb-2">
              Your email has been updated to:
            </p>
            <p className="font-medium text-primary mb-6">{newEmail}</p>
            <p className="text-sm text-base-content/60 mb-6">
              Please use this email address to sign in from now on.
            </p>
            <Button asChild className="btn-primary">
              <Link href="/auth/signin">Sign In with New Email</Link>
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center py-8">
            <div className="bg-error/10 rounded-full p-4 w-fit mx-auto mb-4">
              <XCircle className="h-12 w-12 text-error" />
            </div>
            <h2 className="text-xl font-semibold text-base-content mb-2">
              Verification Failed
            </h2>
            <p className="text-base-content/60 mb-6">
              {errorMessage || 'We could not verify your email address.'}
            </p>
            <div className="flex flex-col gap-2">
              <Button asChild className="btn-primary">
                <Link href="/account">Go to Account Settings</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LoadingFallback() {
  return (
    <Card className="w-full max-w-md">
      <CardContent className="pt-6">
        <div className="text-center py-8">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-base-content mb-2">
            Loading...
          </h2>
        </div>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailChangePage() {
  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <Suspense fallback={<LoadingFallback />}>
        <VerifyEmailChangeContent />
      </Suspense>
    </div>
  );
}
