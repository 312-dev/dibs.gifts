'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const initiateReset = trpc.user.initiatePasswordReset.useMutation({
    onSuccess: () => {
      setSent(true);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    initiateReset.mutate({ email });
  };

  const cardClasses = 'w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl';

  if (sent) {
    return (
      <AuthShell promoTitle="Reset your password">
        <Card className={cardClasses}>
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
              <Mail className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="justify-center">Check your email</CardTitle>
            <CardDescription className="text-center">
              If an account exists for <strong className="text-base-content">{email}</strong>, we&apos;ve sent password reset
              instructions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-base-content/60 text-sm text-center">
              The reset link will expire in 1 hour. If you don&apos;t see the email, check your spam
              folder.
            </p>
            <div className="text-center">
              <Link href="/auth/signin" className="text-primary text-sm hover:underline">
                Back to sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell promoTitle="Reset your password">
      <Card className={cardClasses}>
        <CardHeader>
          <CardTitle>Forgot your password?</CardTitle>
          <CardDescription>
            Enter your email address and we&apos;ll send you a link to reset your password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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
                disabled={initiateReset.isPending}
                autoComplete="email"
                autoFocus
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={initiateReset.isPending || !email}
            >
              {initiateReset.isPending ? 'Sending...' : 'Send Reset Link'}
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
