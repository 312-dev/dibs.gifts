'use client';

import Link from 'next/link';
import { Pin, X, LayoutDashboard, ListChecks, Users, Calendar, Bell, User, type LucideIcon } from 'lucide-react';
import { usePinnedPages, type PinnedPage } from '@/lib/hooks/usePinnedPages';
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
  return Pin;
};

interface PinItemProps {
  page: PinnedPage;
  onUnpin: (path: string) => void;
}

function PinItem({ page, onUnpin }: PinItemProps) {
  const Icon = getPageIcon(page.path);

  return (
    <li className="group relative shrink-0">
      <Link
        href={page.path}
        className={cn(
          'flex items-center gap-1.5 px-2 py-1 rounded-md',
          'bg-base-100 border border-success/30 hover:border-success/50 hover:bg-success/5 transition-colors'
        )}
      >
        <Icon className="h-3.5 w-3.5 text-success" />
        <span className="text-sm text-success whitespace-nowrap">
          {page.title}
        </span>
      </Link>

      {/* Unpin button */}
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onUnpin(page.path);
        }}
        className={cn(
          'absolute -top-1.5 -right-1.5 z-20',
          'flex h-4 w-4 items-center justify-center rounded-full',
          'bg-base-200 text-base-content/50 hover:bg-base-300 hover:text-base-content',
          'opacity-0 group-hover:opacity-100 transition-all'
        )}
        title={`Unpin ${page.title}`}
        aria-label={`Unpin ${page.title}`}
      >
        <X className="h-2.5 w-2.5" />
      </button>
    </li>
  );
}

export function PinnedPages() {
  const { pinnedPages, unpinPage, isLoaded } = usePinnedPages();

  // Don't render until loaded
  if (!isLoaded) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 mb-2 py-1.5 pl-4 bg-success/5 rounded-xl overflow-visible">
      {/* Label */}
      <div className="flex items-center gap-1.5 text-success shrink-0">
        <Pin className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-wide">Pinned</span>
      </div>

      {/* Divider */}
      <div className="w-px h-5 bg-success shrink-0 opacity-30" />

      {/* Page list with horizontal scroll */}
      <ScrollFade fadeColor="from-base-100" fadeWidth="w-8" wrapperClassName="flex-1 min-w-0 overflow-visible">
        <ul className="flex items-center gap-2 py-2 pr-4">
          {pinnedPages.length === 0 ? (
            <li className="text-sm text-success italic whitespace-nowrap leading-normal opacity-50">No pins</li>
          ) : (
            pinnedPages.map((page) => (
              <PinItem
                key={page.path}
                page={page}
                onUnpin={unpinPage}
              />
            ))
          )}
        </ul>
      </ScrollFade>
    </div>
  );
}
