'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ItemPriority } from '@/entities/item/Item.entity';
import { cn } from '@/lib/utils';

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

export const priorityConfig = {
  HIGH: {
    label: 'HIGH PRIORITY',
    color: 'red',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-300',
    badgeColor: 'bg-red-100 text-red-800',
    textColor: 'text-red-700',
    hoverBg: 'bg-red-100/50',
  },
  MEDIUM: {
    label: 'MEDIUM PRIORITY',
    color: 'orange',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-300',
    badgeColor: 'bg-orange-100 text-orange-800',
    textColor: 'text-orange-700',
    hoverBg: 'bg-orange-100/50',
  },
  LOW: {
    label: 'LOW PRIORITY',
    color: 'blue',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-300',
    badgeColor: 'bg-blue-100 text-blue-800',
    textColor: 'text-blue-700',
    hoverBg: 'bg-blue-100/50',
  },
};

export function PriorityRegion({
  priority,
  items,
  children,
  isDragging,
  showRegionBorders: _showRegionBorders,
}: PriorityRegionProps) {
  const config = priorityConfig[priority];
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

  // When not dragging, show a subtle priority badge above items
  if (!isDragging && !isEmpty) {
    return (
      <div ref={setNodeRef}>
        <div className="mb-2 inline-block">
          <div
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium tracking-wide',
              config.badgeColor
            )}
          >
            {config.label}
          </div>
        </div>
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
        'rounded-lg border-2 transition-all duration-200',
        config.borderColor,
        config.bgColor,
        // Enhanced hover highlighting
        isOver && isDragging && [config.hoverBg, 'border-4', 'scale-[1.02]', 'shadow-lg']
      )}
    >
      {/* Region Header */}
      <div
        className={cn(
          'border-b-2 px-4 py-2',
          config.borderColor,
          config.textColor,
          'text-xs font-medium tracking-wider'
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
                  'text-center text-sm transition-all duration-200',
                  isOver ? 'font-medium text-gray-700' : 'text-gray-400'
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
