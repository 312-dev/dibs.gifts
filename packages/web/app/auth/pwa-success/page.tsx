'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { CheckCircle, Smartphone } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';

const AUTO_CLOSE_SECONDS = 10;

export default function PWASuccessPage() {
  const [countdown, setCountdown] = useState(AUTO_CLOSE_SECONDS);

  useEffect(() => {
    // Countdown timer
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Auto-close after countdown
    const closeTimeout = setTimeout(() => {
      window.close();
    }, AUTO_CLOSE_SECONDS * 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(closeTimeout);
    };
  }, []);

  return (
    <AuthShell>
      <Card className="w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
          <CardTitle className="justify-center">You&apos;re signed in!</CardTitle>
          <CardDescription className="text-center">
            You can now return to the Dibgifts app
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-base-content/70 text-sm">
            <Smartphone className="h-4 w-4" />
            <span>Switch back to the app to continue</span>
          </div>
          <p className="text-xs text-base-content/50">
            {countdown > 0
              ? `This window will close in ${countdown} second${countdown !== 1 ? 's' : ''}...`
              : 'Closing...'}
          </p>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
