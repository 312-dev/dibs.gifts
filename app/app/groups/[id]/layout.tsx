import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Group',
};

export default function GroupDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
