'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { CheckCircle, Smartphone } from 'lucide-react';
import { AuthShell } from '@/shared/components/auth/AuthShell';

export default function PWASuccessPage() {
  return (
    <AuthShell>
      <Card className="w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/20">
            <CheckCircle className="h-8 w-8 text-success" />
          </div>
          <CardTitle className="justify-center">You&apos;re signed in!</CardTitle>
          <CardDescription className="text-center">
            You can now return to the dib.gifts app
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <div className="flex items-center justify-center gap-2 text-base-content/70 text-sm">
            <Smartphone className="h-4 w-4" />
            <span>Switch back to the app to continue</span>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
