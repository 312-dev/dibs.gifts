import { ReactNode } from 'react';
import { Navigation } from './Navigation';
import { ThemeSync } from './ThemeSync';
import { Footer } from './Footer';
import { RecentPagesTracker } from './RecentPagesTracker';
import { EmptyWishlistBanner } from './EmptyWishlistBanner';

interface AppLayoutProps {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
  };
}

export function AppLayout({ children, user }: AppLayoutProps) {
  return (
    <div className="bg-base-100 min-h-screen flex flex-col">
      <ThemeSync />
      <RecentPagesTracker />
      <Navigation user={user} />
      <EmptyWishlistBanner />
      <main className="pt-4 pb-8 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
