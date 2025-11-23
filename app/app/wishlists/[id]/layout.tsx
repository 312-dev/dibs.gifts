import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Wishlist',
};

export default function WishlistDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
