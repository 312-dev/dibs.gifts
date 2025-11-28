'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { History, X, Pin, LayoutDashboard, ListChecks, Users, Calendar, Bell, User, GripVertical, type LucideIcon } from 'lucide-react';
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

// Get color class for page icon (non-pinned items)
const getPageColor = (path: string): string => {
  if (path === '/dashboard') return 'text-primary';
  if (path === '/wishlists' || path.startsWith('/wishlists/')) return 'text-primary';
  if (path === '/groups' || path.startsWith('/groups/')) return 'text-secondary';
  if (path.startsWith('/events/')) return 'text-accent';
  if (path === '/notifications') return 'text-warning';
  if (path === '/account') return 'text-info';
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

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'group relative shrink-0',
        isDragging && 'z-50'
      )}
    >
      <div
        className={cn(
          'flex items-center gap-1 px-2 py-1 rounded-md',
          'bg-base-100 border border-success/40 hover:border-success/60 hover:bg-success/5 transition-colors',
          isDragging && 'shadow-lg ring-2 ring-success/50 opacity-90'
        )}
      >
        {/* Drag handle */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          className={cn(
            'flex items-center justify-center touch-none cursor-grab active:cursor-grabbing',
            'text-success/50 hover:text-success/80 transition-colors',
            '-ml-0.5 mr-0.5'
          )}
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <Link
          href={page.path}
          className="flex items-center gap-1.5"
          onClick={(e) => {
            // Prevent navigation when dragging
            if (isDragging) {
              e.preventDefault();
            }
          }}
        >
          <Icon className="h-3.5 w-3.5 text-success" />
          <span className="text-sm text-success whitespace-nowrap">
            {page.title}
          </span>
        </Link>
      </div>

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
        <X className="h-2.5 w-2.5" />
      </button>
    </li>
  );
}

export function RecentPages() {
  const { pinnedPages, pinPage, unpinPage, reorderPins, canPinMore, isLoaded: pinnedLoaded } = usePinnedPages();
  const pinnedPaths = pinnedPages.map(p => p.path);
  const { recentPages, removePage, isLoaded: recentLoaded } = useRecentPages(pinnedPaths);
  const isLoaded = pinnedLoaded && recentLoaded;

  // Calculate how many recent items we can show (max 10 total including pinned)
  const maxRecentToShow = MAX_RECENT_PAGES - pinnedPages.length;
  const displayedRecentPages = recentPages.slice(0, maxRecentToShow);

  // Check if we've hit the max pins (10)
  const canPinMoreItems = pinnedPages.length < MAX_PINNED_PAGES;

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
        const oldIndex = pinnedPages.findIndex((p) => p.path === active.id);
        const newIndex = pinnedPages.findIndex((p) => p.path === over.id);
        reorderPins(oldIndex, newIndex);
      }
    },
    [pinnedPages, reorderPins]
  );

  // Don't render until loaded
  if (!isLoaded) {
    return null;
  }

  // Hide when empty - no pinned and no recent pages
  if (pinnedPages.length === 0 && recentPages.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-3 mb-4 py-1.5 pl-4 bg-base-200/30 rounded-xl overflow-visible">
      {/* Label */}
      <div className="flex items-center gap-1.5 text-base-content shrink-0 opacity-50">
        <History className="h-4 w-4" />
        <span className="text-xs font-medium uppercase tracking-wide hidden sm:inline">Recent</span>
      </div>

      {/* Divider */}
      <div className="w-px h-5 bg-base-300 shrink-0" />

      {/* Page list with horizontal scroll */}
      <ScrollFade fadeColor="from-base-200" fadeWidth="w-8" wrapperClassName="flex-1 min-w-0 overflow-visible">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={pinnedPages.map((p) => p.path)}
            strategy={horizontalListSortingStrategy}
          >
            <ul className="flex items-center gap-2 py-2 pr-4">
              {/* Pinned pages first (with sorting) */}
              {pinnedPages.map((page) => (
                <SortablePinItem
                  key={page.path}
                  page={page}
                  onUnpin={unpinPage}
                />
              ))}

              {/* Divider between pinned and recent (if both exist) */}
              {pinnedPages.length > 0 && displayedRecentPages.length > 0 && (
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
                      {/* Icon container - shows page icon normally, pin icon on hover if can pin */}
                      {canPinMoreItems ? (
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
          </SortableContext>
        </DndContext>
      </ScrollFade>
    </div>
  );
}
