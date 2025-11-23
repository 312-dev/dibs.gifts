import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Authentication Error | dib.gifts',
};

export default function AuthErrorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
