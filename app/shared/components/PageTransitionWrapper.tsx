'use client';

import { ReactNode } from 'react';
import { PageTransitionProvider } from '@/lib/hooks/usePageTransition';

export function PageTransitionWrapper({ children }: { children: ReactNode }) {
  return <PageTransitionProvider>{children}</PageTransitionProvider>;
}
