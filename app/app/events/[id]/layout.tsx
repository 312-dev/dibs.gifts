import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Event',
};

export default function EventDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
