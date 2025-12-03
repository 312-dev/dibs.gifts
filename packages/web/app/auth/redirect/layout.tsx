import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Redirecting...',
};

export default function RedirectLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
