import { ReactNode } from 'react';
import { Navigation } from './Navigation';
import { ThemeSync } from './ThemeSync';
import { Footer } from './Footer';

interface AppLayoutProps {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
  };
}

export function AppLayout({ children, user }: AppLayoutProps) {
  return (
    <div className="bg-background min-h-screen flex flex-col">
      <ThemeSync />
      <Navigation user={user} />
      <main className="py-8 flex-1">{children}</main>
      <Footer />
    </div>
  );
}
