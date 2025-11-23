import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Join Group | dib.gifts',
};

export default function InviteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
