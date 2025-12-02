'use client';

import { useCallback, useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Pin, X, LayoutDashboard, ListChecks, Users, Calendar, Bell, User, GripVertical, type LucideIcon } from 'lucide-react';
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
import { usePinnedPages, type PinnedPage } from '@/lib/hooks/usePinnedPages';
import { cn } from '@/lib/utils/cn';
import { ScrollFade } from './ScrollFade';

// Long-press delay for mobile reordering (in ms)
const MOBILE_LONG_PRESS_DELAY = 2000;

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

interface SortablePinItemProps {
  page: PinnedPage;
  onUnpin: (path: string) => void;
}

function SortablePinItem({ page, onUnpin }: SortablePinItemProps) {
  const [isLongPressing, setIsLongPressing] = useState(false);
  const [isActivated, setIsActivated] = useState(false);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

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

  // Reset activation state when dragging ends
  useEffect(() => {
    if (!isDragging) {
      setIsActivated(false);
    }
  }, [isDragging]);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsLongPressing(false);
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    setIsLongPressing(true);

    longPressTimerRef.current = setTimeout(() => {
      setIsActivated(true);
      setIsLongPressing(false);
    }, MOBILE_LONG_PRESS_DELAY);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !isLongPressing) return;

    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchStartRef.current.x);
    const deltaY = Math.abs(touch.clientY - touchStartRef.current.y);

    // If moved more than 10px, cancel long press (user is scrolling)
    if (deltaX > 10 || deltaY > 10) {
      clearLongPressTimer();
      touchStartRef.current = null;
    }
  }, [isLongPressing, clearLongPressTimer]);

  const handleTouchEnd = useCallback(() => {
    clearLongPressTimer();
    touchStartRef.current = null;
  }, [clearLongPressTimer]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const Icon = getPageIcon(page.path);

  // Combine the sortable listeners with our touch handlers
  const combinedListeners = {
    ...listeners,
    onTouchStart: (e: React.TouchEvent) => {
      handleTouchStart(e);
      listeners?.onTouchStart?.(e as unknown as TouchEvent);
    },
    onTouchMove: (e: React.TouchEvent) => {
      handleTouchMove(e);
      listeners?.onTouchMove?.(e as unknown as TouchEvent);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      handleTouchEnd();
      listeners?.onTouchEnd?.(e as unknown as TouchEvent);
    },
    onTouchCancel: () => {
      handleTouchEnd();
    },
  };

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
          'bg-base-100 border border-success/30 hover:border-success/50 hover:bg-success/5 transition-all',
          // Long press animation - subtle pulse/glow while holding
          isLongPressing && 'animate-pulse border-success/60 bg-success/10',
          // Activated state - lifted appearance
          isActivated && !isDragging && 'scale-105 shadow-lg ring-2 ring-success/50 border-success',
          // Dragging state
          isDragging && 'shadow-xl ring-2 ring-success/50 opacity-90 scale-110'
        )}
      >
        {/* Drag handle */}
        <button
          type="button"
          {...attributes}
          {...combinedListeners}
          className={cn(
            'flex items-center justify-center touch-none cursor-grab active:cursor-grabbing',
            'text-success/40 hover:text-success/70 transition-colors',
            '-ml-0.5 mr-0.5',
            (isActivated || isDragging) && 'text-success'
          )}
          aria-label="Hold to reorder"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>

        <Link
          href={page.path}
          className="flex items-center gap-1.5"
          onClick={(e) => {
            // Prevent navigation when dragging or activated
            if (isDragging || isActivated) {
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
          (isDragging || isActivated) && 'opacity-0'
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
  const { pinnedPages, unpinPage, reorderPins, isLoaded } = usePinnedPages();

  // Configure sensors for both mouse/touch with activation constraints
  // Mouse: small distance threshold to distinguish clicks from drags
  // Touch: long press delay to prevent conflicts with scrolling
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: MOBILE_LONG_PRESS_DELAY,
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
              {pinnedPages.length === 0 ? (
                <li className="text-sm text-success italic whitespace-nowrap leading-normal opacity-50">No pins</li>
              ) : (
                pinnedPages.map((page) => (
                  <SortablePinItem
                    key={page.path}
                    page={page}
                    onUnpin={unpinPage}
                  />
                ))
              )}
            </ul>
          </SortableContext>
        </DndContext>
      </ScrollFade>
    </div>
  );
}
