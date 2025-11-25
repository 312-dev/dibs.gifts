import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Verify Email Change',
};

export default function VerifyEmailChangeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
