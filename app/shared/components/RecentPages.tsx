'use client';

import { useCallback, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { History, X, Pin, PinOff, LayoutDashboard, ListChecks, Users, Calendar, Bell, CircleUserRound, type LucideIcon } from 'lucide-react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useRecentPages, MAX_RECENT_PAGES } from '@/lib/hooks/useRecentPages';
import { usePinnedPages, type PinnedPage, MAX_PINNED_PAGES } from '@/lib/hooks/usePinnedPages';
import { cn } from '@/lib/utils/cn';
import { PortalTooltip } from '@/shared/ui';

// Paths that are shown in the desktop nav bar - hide from recents on desktop to avoid redundancy
const NAV_BAR_PATHS = ['/groups', '/wishlists', '/account'];

// Hook to detect if we're on desktop (md breakpoint = 768px)
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 768px)');
    setIsDesktop(mediaQuery.matches);

    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return isDesktop;
}

// Map path patterns to icons
const getPageIcon = (path: string): LucideIcon => {
  if (path === '/dashboard') return LayoutDashboard;
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return ListChecks;
  if (path === '/groups' || path.startsWith('/groups/')) return Users;
  if (path.startsWith('/events/')) return Calendar;
  if (path === '/notifications') return Bell;
  if (path === '/account') return CircleUserRound;
  return History;
};

// Get color classes for pinned items (icon, text, border, hover states)
const getPinColors = (path: string): { icon: string; text: string; border: string; hoverBorder: string; hoverBg: string; ring: string } => {
  // Groups - pink
  if (path === '/groups' || path.startsWith('/groups/')) {
    return {
      icon: 'text-pink-400',
      text: 'text-pink-400',
      border: 'border-pink-400/40',
      hoverBorder: 'hover:border-pink-400/60',
      hoverBg: 'hover:bg-pink-400/5',
      ring: 'ring-pink-400/50',
    };
  }
  // Wishlists - purple
  if (path === '/wishlists' || path.startsWith('/wishlists/')) {
    return {
      icon: 'text-purple-400',
      text: 'text-purple-400',
      border: 'border-purple-400/40',
      hoverBorder: 'hover:border-purple-400/60',
      hoverBg: 'hover:bg-purple-400/5',
      ring: 'ring-purple-400/50',
    };
  }
  // Profile/Account - green (success)
  if (path === '/account') {
    return {
      icon: 'text-success',
      text: 'text-success',
      border: 'border-success/40',
      hoverBorder: 'hover:border-success/60',
      hoverBg: 'hover:bg-success/5',
      ring: 'ring-success/50',
    };
  }
  // Default - green (success)
  return {
    icon: 'text-success',
    text: 'text-success',
    border: 'border-success/40',
    hoverBorder: 'hover:border-success/60',
    hoverBg: 'hover:bg-success/5',
    ring: 'ring-success/50',
  };
};

// Get color class for page icon (non-pinned items)
const getPageColor = (path: string): string => {
  if (path === '/dashboard') return 'text-primary';
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return 'text-purple-400';
  if (path === '/groups' || path.startsWith('/groups/')) return 'text-pink-400';
  if (path.startsWith('/events/')) return 'text-accent';
  if (path === '/notifications') return 'text-warning';
  if (path === '/account') return 'text-success';
  return 'text-base-content';
};

interface SortablePinItemProps {
  page: PinnedPage;
  onUnpin: (path: string) => void;
}

function SortablePinItem({ page, onUnpin }: SortablePinItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: page.path,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const Icon = getPageIcon(page.path);
  const colors = getPinColors(page.path);

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative shrink-0',
        isDragging && 'z-50'
      )}
    >
      <Link
        href={page.path}
        {...attributes}
        {...listeners}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1 rounded-md touch-none',
          'bg-base-100 border transition-colors',
          colors.border,
          colors.hoverBorder,
          colors.hoverBg,
          isDragging ? `shadow-lg ring-2 ${colors.ring} opacity-90 cursor-grabbing` : 'cursor-grab'
        )}
        onClick={(e) => {
          // Prevent navigation when dragging
          if (isDragging) {
            e.preventDefault();
          }
        }}
      >
        <Icon className={cn('h-3.5 w-3.5', colors.icon)} />
        <span className={cn('text-sm whitespace-nowrap', colors.text)}>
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
          'opacity-0 group-hover:opacity-100 transition-all',
          isDragging && 'opacity-0'
        )}
        title={`Unpin ${page.title}`}
        aria-label={`Unpin ${page.title}`}
      >
        <PinOff className="h-2.5 w-2.5" />
      </button>
    </li>
  );
}

export function RecentPages() {
  const { pinnedPages, pinPage, unpinPage, reorderPins, canPinMore, isLoaded: pinnedLoaded } = usePinnedPages();
  const pinnedPaths = pinnedPages.map(p => p.path);
  const { recentPages, removePage, isLoaded: recentLoaded } = useRecentPages(pinnedPaths);
  const isLoaded = pinnedLoaded && recentLoaded;
  const isDesktop = useIsDesktop();

  // Scroll fade state (desktop only)
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Check scroll position for fade indicators
  const checkScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const { scrollLeft, scrollWidth, clientWidth } = container;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  }, []);

  // Set up scroll listeners
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    checkScroll();
    container.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);

    // Check after content renders
    const timeout = setTimeout(checkScroll, 100);

    return () => {
      container.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      clearTimeout(timeout);
    };
  }, [checkScroll, pinnedPages, recentPages]);

  // On desktop, filter out pages that are already in the nav bar
  const filteredPinnedPages = isDesktop
    ? pinnedPages.filter(p => !NAV_BAR_PATHS.includes(p.path))
    : pinnedPages;
  const filteredRecentPages = isDesktop
    ? recentPages.filter(p => !NAV_BAR_PATHS.includes(p.path))
    : recentPages;

  // Calculate how many recent items we can show (max 10 total including pinned)
  const maxRecentToShow = MAX_RECENT_PAGES - filteredPinnedPages.length;
  const displayedRecentPages = filteredRecentPages.slice(0, maxRecentToShow);

  // Configure sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 150,
        tolerance: 5,
      },
    })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      if (over && active.id !== over.id) {
        // Find indices in the full list (not filtered) for proper reordering
        const oldIndex = pinnedPages.findIndex((p) => p.path === active.id);
        const newIndex = pinnedPages.findIndex((p) => p.path === over.id);
        if (oldIndex !== -1 && newIndex !== -1) {
          reorderPins(oldIndex, newIndex);
        }
      }
    },
    [pinnedPages, reorderPins]
  );

  // Don't render until loaded
  if (!isLoaded) {
    return null;
  }

  // Hide when empty - no pinned and no recent pages (use filtered lists for display)
  if (filteredPinnedPages.length === 0 && filteredRecentPages.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 py-0.5 overflow-visible">
      {/* Label - hidden on mobile */}
      <div className="hidden sm:flex items-center gap-1.5 text-base-content shrink-0 opacity-50">
        <History className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-wide">Recent</span>
      </div>

      {/* Divider - hidden on mobile with the label */}
      <div className="hidden sm:block w-px h-5 bg-base-300 shrink-0" />

      {/* Page list with horizontal scroll */}
      <div className="relative flex-1 min-w-0">
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto overflow-y-visible scrollbar-hide"
          style={isDesktop ? {
            maskImage: `linear-gradient(to right, ${canScrollLeft ? 'transparent' : 'black'} 0%, black 24px, black calc(100% - 24px), ${canScrollRight ? 'transparent' : 'black'} 100%)`,
            WebkitMaskImage: `linear-gradient(to right, ${canScrollLeft ? 'transparent' : 'black'} 0%, black 24px, black calc(100% - 24px), ${canScrollRight ? 'transparent' : 'black'} 100%)`,
          } : undefined}
        >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredPinnedPages.map((p) => p.path)}
            strategy={horizontalListSortingStrategy}
          >
            <ul className="flex items-center gap-2 py-1.5 pr-4 sm:pr-0">
              {/* Pinned pages first (with sorting) */}
              {filteredPinnedPages.map((page) => (
                <SortablePinItem
                  key={page.path}
                  page={page}
                  onUnpin={unpinPage}
                />
              ))}

              {/* Divider between pinned and recent (if both exist) */}
              {filteredPinnedPages.length > 0 && displayedRecentPages.length > 0 && (
                <li className="w-px h-5 bg-base-300 shrink-0 mx-1" aria-hidden="true" />
              )}

              {/* Recent pages (non-pinned) */}
              {displayedRecentPages.map((page) => {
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
                      {/* Icon container - shows page icon normally, pin icon on hover */}
                      <PortalTooltip label="Pin this" position="bottom">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            pinPage(page.path, page.title);
                          }}
                          className="relative h-3.5 w-3.5 flex items-center justify-center"
                          aria-label={`Pin ${page.title}`}
                        >
                          <Icon className={cn('h-3.5 w-3.5 group-hover:text-transparent transition-colors', colorClass)} />
                          <Pin className="h-3.5 w-3.5 text-transparent group-hover:text-success absolute inset-0 transition-colors" />
                        </button>
                      </PortalTooltip>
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
          </SortableContext>
        </DndContext>
        </div>
      </div>
    </div>
  );
}
