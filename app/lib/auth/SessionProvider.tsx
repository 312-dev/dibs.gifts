'use client';

import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  // NextAuth will automatically fetch the session from /api/auth/session
  // Our server-side auth() wrapper will provide the dev user session in development
  return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>;
}
