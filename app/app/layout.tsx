import type { Metadata } from 'next';
import { Nunito, Poppins, Caveat } from 'next/font/google';
import './globals.css';
import { TRPCProvider } from '@/lib/trpc/Provider';
import { SessionProvider } from '@/lib/auth/SessionProvider';
import { ToastProvider } from '@/shared/components/ToastProvider';
import { CookieConsent } from '@/shared/components/CookieConsent';
import { PendingDeletionGuard } from '@/shared/components/PendingDeletionGuard';
import { ZoomProvider } from '@/lib/hooks/useZoom';
import { PageTransitionWrapper } from '@/shared/components/PageTransitionWrapper';

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-nunito',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-poppins',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-caveat',
});

export const metadata: Metadata = {
  title: {
    default: 'dib.gifts',
    template: '%s | dib.gifts',
  },
  description: 'A collaborative wishlist application for families and friends',
  icons: {
    icon: [
      {
        url: '/favicon-light.svg',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/favicon-dark.svg',
        media: '(prefers-color-scheme: dark)',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Prevent flash of unstyled content (FOUC) by applying theme immediately */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme') || 'system';
                  var resolvedTheme = theme;

                  if (theme === 'system') {
                    resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }

                  document.documentElement.setAttribute('data-theme', resolvedTheme);
                  if (resolvedTheme === 'dark') {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className={`${nunito.variable} ${poppins.variable} ${caveat.variable} font-sans antialiased bg-base-100 text-base-content`}>
        <SessionProvider>
          <TRPCProvider>
            <ZoomProvider>
              <PageTransitionWrapper>
                <ToastProvider>
                  <PendingDeletionGuard>
                    {children}
                  </PendingDeletionGuard>
                  <CookieConsent />
                </ToastProvider>
              </PageTransitionWrapper>
            </ZoomProvider>
          </TRPCProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
