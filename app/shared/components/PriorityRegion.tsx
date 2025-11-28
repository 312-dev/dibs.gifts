'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ItemPriority } from '@/shared/types/item-priority';
import { cn } from '@/lib/utils';
import { priorityTheme } from '@/shared/lib/priorityTheme';

interface PrioritizedItem {
  id: string;
  priority?: ItemPriority | null;
}

interface PriorityRegionProps {
  priority: ItemPriority;
  items: PrioritizedItem[];
  children: React.ReactNode;
  isDragging: boolean;
  showRegionBorders: boolean;
}

// Legacy export for backward compatibility
export const priorityConfig = priorityTheme;

export function PriorityRegion({
  priority,
  items,
  children,
  isDragging,
  showRegionBorders,
}: PriorityRegionProps) {
  const config = priorityTheme[priority];
  const { setNodeRef, isOver } = useDroppable({
    id: `priority-${priority}`,
    data: {
      type: 'priority-region',
      priority,
    },
  });

  const itemIds = items.map((item) => item.id);
  const isEmpty = items.length === 0;

  // Don't render empty regions when not dragging
  if (isEmpty && !isDragging) {
    return null;
  }

  // When not dragging, show items with optional priority badge
  // Only show the badge if there are mixed priorities (showRegionBorders is true)
  if (!isDragging && !isEmpty) {
    return (
      <div ref={setNodeRef}>
        {showRegionBorders && (
          <div className="mb-2 inline-block">
            <div
              className={cn(
                'rounded-full px-3 py-1 text-xs font-bold tracking-wide border',
                config.badge
              )}
            >
              {config.label}
            </div>
          </div>
        )}
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-4">{children}</div>
        </SortableContext>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg border-2 transition-colors duration-200',
        config.region,
        // Enhanced hover highlighting
        isOver && isDragging && [config.hover, 'border-4', 'scale-[1.02]', 'shadow-lg']
      )}
    >
      {/* Region Header */}
      <div
        className={cn(
          'border-b-2 px-4 py-2',
          config.region.split(' ').find(c => c.startsWith('border-')),
          config.text,
          'text-xs font-bold tracking-wider'
        )}
      >
        {config.label}
      </div>

      {/* Items Container */}
      <div className={cn('p-4', isEmpty && isDragging && 'min-h-[120px]')}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {isEmpty && isDragging ? (
            <div className="flex h-full items-center justify-center">
              <div
                className={cn(
                  'text-center text-sm transition-colors duration-200',
                  isOver ? 'font-semibold text-base-content' : 'text-base-content/60'
                )}
              >
                Drop here to set {priority.toLowerCase()} priority
              </div>
            </div>
          ) : (
            <div className="space-y-4">{children}</div>
          )}
        </SortableContext>
      </div>
    </div>
  );
}
