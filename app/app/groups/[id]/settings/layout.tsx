import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Group Settings',
};

export default function GroupSettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
