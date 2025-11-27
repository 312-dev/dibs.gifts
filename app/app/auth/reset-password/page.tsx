'use client';

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import Link from 'next/link';
import { Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: tokenCheck, isLoading: isCheckingToken } = trpc.user.checkPasswordResetToken.useQuery(
    { token: token || '' },
    { enabled: !!token }
  );

  const resetPassword = trpc.user.verifyPasswordReset.useMutation({
    onSuccess: () => {
      setSuccess(true);
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (!token) {
      setError('Invalid reset link');
      return;
    }

    resetPassword.mutate({
      token,
      newPassword: password,
      confirmPassword,
    });
  };

  const cardClasses = 'w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl';

  // No token provided
  if (!token) {
    return (
      <AuthShell promoTitle="Reset your password">
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-error/20">
              <AlertTriangle className="h-8 w-8 text-error" />
            </div>
            <CardTitle className="justify-center">Invalid Reset Link</CardTitle>
            <CardDescription className="text-center">
              This password reset link is invalid or missing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <Link href="/auth/forgot-password" className="text-primary text-sm hover:underline">
                Request a new reset link
              </Link>
            </div>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Checking token validity
  if (isCheckingToken) {
    return (
      <AuthShell promoTitle="Reset your password">
        <Card className={cardClasses}>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-base-content/60 mt-4 text-sm">Verifying reset link...</p>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Token is invalid or expired
  if (tokenCheck && !tokenCheck.valid) {
    return (
      <AuthShell promoTitle="Reset your password">
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-error/20">
              <AlertTriangle className="h-8 w-8 text-error" />
            </div>
            <CardTitle className="justify-center">Reset Link Invalid</CardTitle>
            <CardDescription className="text-center">{tokenCheck.reason}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <Link href="/auth/forgot-password" className="text-primary text-sm hover:underline">
                Request a new reset link
              </Link>
            </div>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Password reset successful
  if (success) {
    return (
      <AuthShell promoTitle="Reset your password">
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">Password Reset Successful</CardTitle>
            <CardDescription className="text-center">
              Your password has been updated. You can now sign in with your new password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={() => router.push('/auth/signin')}>
              Sign In
            </Button>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  // Reset password form
  return (
    <AuthShell promoTitle="Reset your password">
      <Card className={cardClasses}>
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>Enter your new password below.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="alert alert-error mb-4">
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium">
                New Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={resetPassword.isPending}
                autoComplete="new-password"
                autoFocus
                minLength={12}
              />
              <div className="rounded-lg bg-base-200 p-3 text-xs text-base-content/70">
                <p className="font-medium text-base-content/80 mb-1">Password requirements:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>At least 12 characters</li>
                  <li>One uppercase letter</li>
                  <li>One lowercase letter</li>
                  <li>One number</li>
                </ul>
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium">
                Confirm Password
              </label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={resetPassword.isPending}
                autoComplete="new-password"
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={resetPassword.isPending || !password || !confirmPassword}
            >
              {resetPassword.isPending ? 'Resetting...' : 'Reset Password'}
            </Button>
            <div className="text-center">
              <Link href="/auth/signin" className="text-primary text-sm hover:underline">
                Back to sign in
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell promoTitle="Reset your password">
          <Card className="w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-base-content/60 mt-4 text-sm">Loading...</p>
            </CardContent>
          </Card>
        </AuthShell>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
