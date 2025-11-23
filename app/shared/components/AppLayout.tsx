'use client';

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
    <div className="bg-base-100 min-h-screen flex flex-col">
      <ThemeSync />
      <Navigation user={user} />
      <main className="py-8 flex-1 [view-transition-name:page-content]">
        {children}
      </main>
      <Footer />
    </div>
  );
}
