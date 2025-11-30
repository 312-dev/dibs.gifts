import type { Metadata, Viewport } from 'next';
import { Nunito, Poppins, Caveat } from 'next/font/google';
import './globals.css';
import './scrollbar.css';
import { TRPCProvider } from '@/lib/trpc/Provider';
import { SessionProvider } from '@/lib/auth/SessionProvider';
import { ToastProvider } from '@/shared/components/ToastProvider';
import { CookieConsent } from '@/shared/components/CookieConsent';
import { PendingDeletionGuard } from '@/shared/components/PendingDeletionGuard';
import { ZoomProvider } from '@/lib/hooks/useZoom';
import { PeekProofProvider } from '@/lib/hooks/usePeekProofMode';
import { ServiceWorkerProvider } from '@/shared/components/ServiceWorkerProvider';
import { PeekProofBanner } from '@/shared/components/PeekProofBanner';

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

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#422AD5' },
    { media: '(prefers-color-scheme: dark)', color: '#605DFF' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://dib.gifts'),
  title: {
    default: 'Dibgifts',
    template: '%s',
  },
  description:
    'Create and share wishlists for birthdays, holidays, and special occasions. Coordinate gift-giving with family and friends to avoid duplicate gifts. Free, easy, and fun!',
  keywords: [
    'wishlist',
    'gift registry',
    'birthday wishlist',
    'christmas wishlist',
    'holiday gifts',
    'gift coordination',
    'family wishlist',
    'gift ideas',
    'wedding registry alternative',
    'baby shower registry',
  ],
  authors: [{ name: 'Dibgifts' }],
  creator: 'Dibgifts',
  publisher: 'Dibgifts',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dib.gifts',
    siteName: 'Dibgifts',
    title: 'Dibgifts - Create & Share Wishlists with Family and Friends',
    description:
      'Create and share wishlists for birthdays, holidays, and special occasions. Coordinate gift-giving with family and friends to avoid duplicate gifts.',
    // Images are generated dynamically via opengraph-image.tsx
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dibgifts - Create & Share Wishlists with Family and Friends',
    description:
      'Create and share wishlists for birthdays, holidays, and special occasions. Coordinate gift-giving to avoid duplicate gifts.',
    // Images are generated dynamically via twitter-image.tsx
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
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
    apple: '/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
  alternates: {
    canonical: 'https://dib.gifts',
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
            <ServiceWorkerProvider>
              <ZoomProvider>
                <PeekProofProvider>
                  <ToastProvider>
                    <PeekProofBanner />
                    <PendingDeletionGuard>
                      {children}
                    </PendingDeletionGuard>
                    <CookieConsent />
                  </ToastProvider>
                </PeekProofProvider>
              </ZoomProvider>
            </ServiceWorkerProvider>
          </TRPCProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
