'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/shared/ui';
import { priorityConfig } from './PriorityRegion';
import { ItemPriority } from '@/entities/item/Item.entity';

interface ReorderableItem {
  id: string;
  priority?: ItemPriority | null;
}

interface DraggableItemCardProps {
  item: ReorderableItem;
  isOwner: boolean;
  isDragDisabled: boolean;
  hasMixedPriorities?: boolean;
  children: React.ReactNode;
}

export const DraggableItemCard = React.memo(function DraggableItemCard({
  item,
  isOwner,
  isDragDisabled,
  hasMixedPriorities = false,
  children,
}: DraggableItemCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: isDragDisabled || !isOwner,
    data: {
      type: 'item',
      item,
    },
    transition: {
      duration: 200,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  // Determine border color based on priority and context
  const shouldShowPriorityBorder = hasMixedPriorities && item.priority;
  const isHighOrMedium = item.priority === 'HIGH' || item.priority === 'MEDIUM';

  // Get priority color configuration (only for HIGH and MEDIUM when there are mixed priorities)
  const priorityStyle =
    shouldShowPriorityBorder && isHighOrMedium
      ? priorityConfig[item.priority as ItemPriority]
      : null;

  return (
    <div ref={setNodeRef} style={style} className="relative">
      <Card
        className={cn(
          'transition-transform transition-shadow transition-colors duration-200',
          // Priority-colored border for HIGH/MEDIUM when there are mixed priorities
          priorityStyle && ['border-2', priorityStyle.borderColor],
          // Dragging state
          isDragging && 'scale-[0.98] shadow-lg'
        )}
      >
        <CardContent className="p-6">
          <div className="flex gap-4">
            {/* Drag Handle - Only visible for owners */}
            {isOwner && (
              <div className="flex items-center">
                <button
                  type="button"
                  {...attributes}
                  {...listeners}
                  disabled={isDragDisabled}
                  className={cn(
                    'text-muted-foreground flex h-full w-6 touch-none items-center justify-center transition-colors',
                    isDragDisabled
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:text-foreground cursor-grab active:cursor-grabbing'
                  )}
                  title={
                    isDragDisabled
                      ? 'Switch to Priority sorting to reorder items'
                      : 'Drag to reorder'
                  }
                  aria-label="Drag handle to reorder item"
                >
                  <GripVertical className="h-6 w-6" />
                </button>
              </div>
            )}

            {/* Item Content */}
            <div className="flex-1">{children}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
