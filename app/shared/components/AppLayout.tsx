import { ReactNode } from 'react';
import { Navigation } from './Navigation';
import { ThemeSync } from './ThemeSync';

interface AppLayoutProps {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
  };
}

export function AppLayout({ children, user }: AppLayoutProps) {
  return (
    <div className="bg-background min-h-screen">
      <ThemeSync />
      <Navigation user={user} />
      <main className="py-8">{children}</main>
    </div>
  );
}
