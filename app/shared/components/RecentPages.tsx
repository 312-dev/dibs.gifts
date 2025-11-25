'use client';

import Link from 'next/link';
import { History, X, LayoutDashboard, ListChecks, Users, Calendar, Bell, User, type LucideIcon } from 'lucide-react';
import { useRecentPages } from '@/lib/hooks/useRecentPages';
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
  if (path === '/dashboard') return 'text-primary bg-primary/10';
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return 'text-primary bg-primary/10';
  if (path === '/groups' || path.startsWith('/groups/')) return 'text-secondary bg-secondary/10';
  if (path.startsWith('/events/')) return 'text-accent bg-accent/10';
  if (path === '/notifications') return 'text-warning bg-warning/10';
  if (path === '/account') return 'text-info bg-info/10';
  return 'text-base-content/70 bg-base-200';
};

export function RecentPages() {
  const { recentPages, removePage, isLoaded } = useRecentPages();

  // Don't render until loaded
  if (!isLoaded) {
    return null;
  }

  // Hide when empty - will show once user navigates to other pages
  if (recentPages.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 mb-6 -mt-4 py-2 pl-4 bg-base-200/30 rounded-xl">
      {/* Label */}
      <div className="flex items-center gap-1.5 text-base-content/50 shrink-0">
        <History className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-wide">Recent</span>
      </div>

      {/* Divider */}
      <div className="w-px h-5 bg-base-300 shrink-0" />

      {/* Page list with horizontal scroll */}
      <ScrollFade fadeColor="from-base-200" fadeWidth="w-8" wrapperClassName="flex-1 min-w-0">
        <ul className="flex items-center gap-2 pt-2 pb-1 pr-4">
          {recentPages.map((page) => {
            const Icon = getPageIcon(page.path);
            const colorClass = getPageColor(page.path);

            return (
              <li key={page.path} className="group relative shrink-0">
                <Link
                  href={page.path}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1 rounded-md',
                    'bg-base-100 border border-base-300 hover:border-primary/30 hover:bg-primary/5 transition-colors'
                  )}
                >
                  <Icon className={cn('h-3.5 w-3.5', colorClass.split(' ')[0])} />
                  <span className="text-sm text-base-content whitespace-nowrap">
                    {page.title}
                  </span>
                </Link>
                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removePage(page.path);
                  }}
                  className={cn(
                    'absolute -top-1.5 -right-1.5',
                    'flex h-4 w-4 items-center justify-center rounded-full',
                    'bg-base-100 border border-base-300 text-base-content/40 hover:text-error hover:border-error/30',
                    'opacity-0 group-hover:opacity-100 transition-all'
                  )}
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
