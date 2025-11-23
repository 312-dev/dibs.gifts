import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Add to Wishlist Button | dib.gifts',
  description: 'Install the dib.gifts bookmarklet to easily add items to your wishlist from any website.',
};

export default function BookmarkletLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
