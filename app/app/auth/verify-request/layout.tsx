import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Check Your Email | dib.gifts',
};

export default function VerifyRequestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
