'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileEdit } from 'lucide-react';
import { Card, CardTitle, CardDescription, CardContent } from '@/shared/ui';
import { WishlistIcon, GroupIcon, ProfileIcon } from '@/shared/components/CardIcons';
import { DibsChecklist } from '@/shared/components/DibsChecklist';
import { ActivityCarousel } from '@/shared/components/ActivityCarousel';
import { RecentPages } from '@/shared/components/RecentPages';
import { GroupDibsCarousel } from '@/shared/components/GroupDibsCarousel';
import { useDashboardModules, type DashboardModuleId } from '@/lib/hooks/useDashboardModules';
import { trpc } from '@/lib/trpc/client';

// Quick Links component (extracted for reuse)
function QuickLinks() {
  // Fetch user's draft items
  const { data: draftItems } = trpc.item.getDrafts.useQuery();
  const hasDrafts = draftItems && draftItems.length > 0;

  return (
    <div className="space-y-3">
      {/* Unpublished Drafts Alert - shown above quick links when user has drafts */}
      {hasDrafts && (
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
      )}

      <div className="grid gap-3 grid-cols-3">
        {/* My Groups */}
        <Link href="/groups" className="block">
          <Card className="h-full border-l-4 border-primary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-3 md:p-5">
              <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                  <GroupIcon className="w-5 h-5 text-primary" />
                </div>
                <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Groups</CardTitle>
              </div>
              <CardDescription className="hidden md:block text-sm text-base-content/60">
                Manage your family and friend groups
              </CardDescription>
            </CardContent>
          </Card>
        </Link>

        {/* My Wishlists */}
        <Link href="/wishlists" className="block">
          <Card className="h-full border-l-4 border-secondary hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-3 md:p-5">
              <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                <div className="p-2 rounded-lg bg-secondary/10 shrink-0">
                  <WishlistIcon className="w-5 h-5 text-secondary" />
                </div>
                <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Wishlists</CardTitle>
              </div>
              <CardDescription className="hidden md:block text-sm text-base-content/60">
                Create and manage your wishlists
              </CardDescription>
            </CardContent>
          </Card>
        </Link>

        {/* Profile Settings */}
        <Link href="/account" className="block">
          <Card className="h-full border-l-4 border-accent hover:shadow-lg transition-shadow duration-200 cursor-pointer">
            <CardContent className="p-3 md:p-5">
              <div className="flex flex-col items-center text-center md:flex-row md:text-left gap-2 md:gap-3 md:mb-2">
                <div className="p-2 rounded-lg bg-accent/10 shrink-0">
                  <ProfileIcon className="w-5 h-5 text-accent" />
                </div>
                <CardTitle className="text-sm md:text-lg font-semibold leading-tight">Profile</CardTitle>
              </div>
              <CardDescription className="hidden md:block text-sm text-base-content/60">
                Update your profile and preferences
              </CardDescription>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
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
const MODULE_COMPONENTS: Record<DashboardModuleId, React.ComponentType> = {
  recentPages: RecentPages,
  quickLinks: QuickLinks,
  groupDibsCarousel: ActivityOrGroupDibs, // Use wrapper instead
  activityCarousel: () => null, // Handled by wrapper above
  dibsChecklist: DibsChecklist,
};

// Modules that are "compact" (recent pages) vs "content" modules
// Compact modules have minimal spacing between them, content modules have more
const COMPACT_MODULES: DashboardModuleId[] = ['recentPages'];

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
        {/* Pinned/Recent placeholder */}
        <div className="h-12 bg-base-200/30 rounded-xl animate-pulse" />
        <div className="h-12 bg-base-200/30 rounded-xl animate-pulse" />

        {/* Quick links placeholder */}
        <div className="grid gap-3 grid-cols-3">
          <div className="h-24 bg-base-200/50 rounded-lg animate-pulse" />
          <div className="h-24 bg-base-200/50 rounded-lg animate-pulse" />
          <div className="h-24 bg-base-200/50 rounded-lg animate-pulse" />
        </div>

        {/* Activity placeholder */}
        <div className="mt-8 h-64 bg-base-200/50 rounded-lg animate-pulse" />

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

        // Skip rendering the activityCarousel module since it's handled by the wrapper
        if (moduleConfig.id === 'activityCarousel') return null;

        const isCompact = COMPACT_MODULES.includes(moduleConfig.id);
        const prevModule = index > 0 ? visibleModules[index - 1] : null;
        const prevIsCompact = prevModule ? COMPACT_MODULES.includes(prevModule.id) : false;

        // Determine spacing based on module types:
        // - Compact after compact: no extra margin (they have internal spacing)
        // - Content after compact: mt-4 (moderate gap)
        // - Compact after content: mt-4 (moderate gap)
        // - Content after content: mt-8 (larger gap between major sections)
        // - Dibs after activity: mt-4 (match quickLinks→activity visual spacing)
        let spacingClass = '';
        if (index > 0) {
          // Special case: reduce spacing between activity feed and dibs list
          if (moduleConfig.id === 'dibsChecklist' &&
              prevModule?.id === 'groupDibsCarousel') {
            spacingClass = 'mt-4';
          } else if (isCompact && prevIsCompact) {
            spacingClass = ''; // Compact modules handle their own spacing
          } else if (!isCompact && !prevIsCompact) {
            spacingClass = 'mt-8'; // Large gap between content sections
          } else {
            spacingClass = 'mt-4'; // Moderate gap when transitioning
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
