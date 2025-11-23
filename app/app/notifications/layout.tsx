import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notifications | dib.gifts',
};

export default function NotificationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
