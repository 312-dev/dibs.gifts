'use client';

import { RecentPages } from './RecentPages';
import { useDashboardModules } from '@/lib/hooks/useDashboardModules';

export function RecentPagesBanner() {
  const { isModuleVisible, isLoaded } = useDashboardModules();

  // Don't render until loaded, and respect visibility setting
  if (!isLoaded || !isModuleVisible('recentPages')) {
    return null;
  }

  return (
    <div className="w-full bg-base-200/30 mb-4 -mt-4 pt-4 pb-2">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <RecentPages />
      </div>
    </div>
  );
}
