import { Mail } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { AuthShell } from '@/shared/components/auth/AuthShell';

export default function VerifyRequestPage() {
  return (
    <AuthShell promoTitle="Check your email">
      <Card className="w-full max-w-md lg:max-w-none border-base-200/60 shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/20">
            <Mail className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="justify-center">Check your email</CardTitle>
          <CardDescription className="text-center">
            A sign-in link has been sent to your email address. Click the link in the email to sign
            in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-base-200 rounded-lg p-4 text-sm">
            <p className="mb-2 font-medium text-base-content">Tips:</p>
            <ul className="text-base-content/70 space-y-1.5">
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>Check your spam folder if you don&apos;t see the email</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>The link will expire in 24 hours</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary">•</span>
                <span>You can close this window</span>
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
