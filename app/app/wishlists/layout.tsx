import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Wishlists',
};

export default function WishlistsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
