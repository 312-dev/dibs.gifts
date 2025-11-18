import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import type { Metadata } from 'next';
import { Nunito, Poppins, Caveat } from 'next/font/google';
import './globals.css';
import { TRPCProvider } from '@/lib/trpc/Provider';
import { SessionProvider } from '@/lib/auth/SessionProvider';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import { MantineProviderWrapper } from '@/lib/providers/MantineProviderWrapper';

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
  title: 'dib.gifts',
  description: 'A collaborative wishlist application for families and friends',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${nunito.variable} ${poppins.variable} ${caveat.variable} font-sans antialiased`}>
        <ThemeProvider>
          <SessionProvider>
            <TRPCProvider>
              <MantineProviderWrapper>{children}</MantineProviderWrapper>
            </TRPCProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
