import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Redirecting... | dib.gifts',
};

export default function RedirectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
