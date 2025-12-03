'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileEdit } from 'lucide-react';
import { Card, CardTitle, CardDescription, CardContent } from '@/shared/ui';
import { DibsChecklist } from '@/shared/components/DibsChecklist';
import { ActivityCarousel } from '@/shared/components/ActivityCarousel';
import { GroupDibsCarousel } from '@/shared/components/GroupDibsCarousel';
import { useDashboardModules, type DashboardModuleId } from '@/lib/hooks/useDashboardModules';
import { trpc } from '@/lib/trpc/client';

// Unpublished Drafts widget - only shows when user has drafts
function UnpublishedDrafts() {
  const { data: draftItems } = trpc.item.getDrafts.useQuery();
  const hasDrafts = draftItems && draftItems.length > 0;

  // Don't render anything if no drafts
  if (!hasDrafts) {
    return null;
  }

  return (
    <Link href="/wishlists/drafts" className="block">
      <Card className="border-l-4 border-warning hover:shadow-lg transition-shadow duration-200 cursor-pointer bg-warning/5">
        <CardContent className="p-3 md:p-5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning/20 shrink-0">
              <FileEdit className="w-5 h-5 text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-sm md:text-base font-semibold text-warning">
                {draftItems.length} Unpublished {draftItems.length === 1 ? 'Item' : 'Items'}
              </CardTitle>
              <CardDescription className="text-xs md:text-sm text-base-content/60">
                Items you&apos;ve drafted but not published to your list yet
              </CardDescription>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// Wrapper component that shows GroupDibsCarousel if available, otherwise ActivityCarousel
function ActivityOrGroupDibs() {
  const [hasGroupDibs, setHasGroupDibs] = useState<boolean | null>(null);

  // Don't render ActivityCarousel until we know there are no group dibs
  if (hasGroupDibs === null || hasGroupDibs === true) {
    return <GroupDibsCarousel onHasContent={setHasGroupDibs} />;
  }

  return <ActivityCarousel />;
}

// Module component map
// Note: recentPages is now rendered separately in RecentPagesBanner
// Note: quickLinks renamed to unpublishedDrafts (only shows when drafts exist)
const MODULE_COMPONENTS: Record<DashboardModuleId, React.ComponentType | null> = {
  recentPages: null, // Rendered separately in dashboard page
  quickLinks: UnpublishedDrafts, // Renamed: now only shows drafts widget
  groupDibsCarousel: ActivityOrGroupDibs, // Use wrapper instead
  activityCarousel: null, // Handled by wrapper above
  dibsChecklist: DibsChecklist,
};

// Anchor IDs for specific modules (for scroll navigation)
const MODULE_ANCHORS: Partial<Record<DashboardModuleId, string>> = {
  groupDibsCarousel: 'group-dibs',
  dibsChecklist: 'my-dibs',
};

export function DashboardModules() {
  const { visibleModules, isLoaded } = useDashboardModules();

  // Handle hash-based scrolling after modules are loaded
  // This is needed because Next.js client-side navigation doesn't auto-scroll to hash
  useEffect(() => {
    if (!isLoaded) return;

    const hash = window.location.hash.slice(1); // Remove the # prefix
    if (hash) {
      // Small delay to ensure DOM is fully rendered
      const timeoutId = setTimeout(() => {
        const element = document.getElementById(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [isLoaded]);

  // Show skeleton/loading state while preferences load
  if (!isLoaded) {
    return (
      <div className="space-y-4">
        {/* Activity placeholder */}
        <div className="h-64 bg-base-200/50 rounded-lg animate-pulse" />

        {/* Dibs placeholder */}
        <div className="h-96 bg-base-200/50 rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {visibleModules.map((moduleConfig, index) => {
        const Component = MODULE_COMPONENTS[moduleConfig.id];
        const anchorId = MODULE_ANCHORS[moduleConfig.id];

        if (!Component) return null;

        // Skip modules that are rendered elsewhere
        if (moduleConfig.id === 'activityCarousel' || moduleConfig.id === 'recentPages') return null;

        // Find previous visible module for spacing calculation
        const prevVisibleIndex = visibleModules
          .slice(0, index)
          .findLastIndex(m => MODULE_COMPONENTS[m.id] && m.id !== 'activityCarousel' && m.id !== 'recentPages');
        const prevModule = prevVisibleIndex >= 0 ? visibleModules[prevVisibleIndex] : null;

        // Determine spacing between content modules
        // - Dibs after activity: mt-4 (moderate gap)
        // - Other content modules: mt-8 (larger gap between major sections)
        let spacingClass = '';
        if (prevModule) {
          if (moduleConfig.id === 'dibsChecklist' && prevModule.id === 'groupDibsCarousel') {
            spacingClass = 'mt-4';
          } else {
            spacingClass = 'mt-8';
          }
        }

        return (
          <div
            key={moduleConfig.id}
            id={anchorId}
            className={`${spacingClass} ${anchorId ? 'scroll-mt-24' : ''}`}
          >
            <Component />
          </div>
        );
      })}
    </div>
  );
}
