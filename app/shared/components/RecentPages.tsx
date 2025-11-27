'use client';

import Link from 'next/link';
import { History, X, Pin, LayoutDashboard, ListChecks, Users, Calendar, Bell, User, type LucideIcon } from 'lucide-react';
import { useRecentPages } from '@/lib/hooks/useRecentPages';
import { usePinnedPages } from '@/lib/hooks/usePinnedPages';
import { cn } from '@/lib/utils/cn';
import { ScrollFade } from './ScrollFade';

// Map path patterns to icons
const getPageIcon = (path: string): LucideIcon => {
  if (path === '/dashboard') return LayoutDashboard;
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return ListChecks;
  if (path === '/groups' || path.startsWith('/groups/')) return Users;
  if (path.startsWith('/events/')) return Calendar;
  if (path === '/notifications') return Bell;
  if (path === '/account') return User;
  return History;
};

// Get color class for page icon
const getPageColor = (path: string): string => {
  if (path === '/dashboard') return 'text-primary';
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return 'text-primary';
  if (path === '/groups' || path.startsWith('/groups/')) return 'text-secondary';
  if (path.startsWith('/events/')) return 'text-accent';
  if (path === '/notifications') return 'text-warning';
  if (path === '/account') return 'text-info';
  return 'text-base-content';
};

export function RecentPages() {
  const { pinnedPages, pinPage, canPinMore, isLoaded: pinnedLoaded } = usePinnedPages();
  const pinnedPaths = pinnedPages.map(p => p.path);
  const { recentPages, removePage, isLoaded: recentLoaded } = useRecentPages(pinnedPaths);
  const isLoaded = pinnedLoaded && recentLoaded;

  // Don't render until loaded
  if (!isLoaded) {
    return null;
  }

  // Hide when empty - will show once user navigates to other pages
  if (recentPages.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 mb-4 py-1.5 pl-4 bg-base-200/30 rounded-xl overflow-visible">
      {/* Label */}
      <div className="flex items-center gap-1.5 text-base-content shrink-0 opacity-50">
        <History className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-wide">Recent</span>
      </div>

      {/* Divider */}
      <div className="w-px h-5 bg-base-300 shrink-0" />

      {/* Page list with horizontal scroll */}
      <ScrollFade fadeColor="from-base-200" fadeWidth="w-8" wrapperClassName="flex-1 min-w-0 overflow-visible">
        <ul className="flex items-center gap-2 py-2 pr-4">
          {recentPages.map((page) => {
            const Icon = getPageIcon(page.path);
            const colorClass = getPageColor(page.path);

            return (
              <li key={page.path} className="group relative shrink-0">
                <div
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-md',
                    'bg-base-100 border border-base-300 hover:border-primary/30 hover:bg-primary/5 transition-colors'
                  )}
                >
                  {/* Icon container - shows page icon normally, pin icon on hover if can pin */}
                  {canPinMore ? (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        pinPage(page.path, page.title);
                      }}
                      className="relative h-3.5 w-3.5 flex items-center justify-center"
                      title="Pin to dashboard"
                      aria-label={`Pin ${page.title} to dashboard`}
                    >
                      <Icon className={cn('h-3.5 w-3.5 group-hover:opacity-0 transition-opacity', colorClass)} />
                      <Pin className="h-3.5 w-3.5 text-success absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ) : (
                    <Icon className={cn('h-3.5 w-3.5', colorClass)} />
                  )}
                  <Link
                    href={page.path}
                    className="text-sm text-base-content whitespace-nowrap"
                  >
                    {page.title}
                  </Link>
                </div>
                {/* Remove button - positioned outside container */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removePage(page.path);
                  }}
                  className={cn(
                    'absolute -top-1.5 -right-1.5 z-20',
                    'flex h-4 w-4 items-center justify-center rounded-full',
                    'bg-base-200 text-base-content/50 hover:bg-base-300 hover:text-base-content',
                    'opacity-0 group-hover:opacity-100 transition-all'
                  )}
                  title={`Remove ${page.title} from recent pages`}
                  aria-label={`Remove ${page.title} from recent pages`}
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </li>
            );
          })}
        </ul>
      </ScrollFade>
    </div>
  );
}
