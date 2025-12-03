import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Wishlists',
  description:
    'View and manage all your wishlists. Create new wishlists for birthdays, holidays, and special occasions.',
  robots: {
    index: false, // User-specific content should not be indexed
    follow: false,
  },
};

export default function WishlistsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
