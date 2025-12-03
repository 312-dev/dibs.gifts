import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Check Your Email',
};

export default function VerifyRequestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
