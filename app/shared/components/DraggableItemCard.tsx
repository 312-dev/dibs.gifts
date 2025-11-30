'use client';

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/shared/ui';
import { priorityConfig } from './PriorityRegion';
import { ItemPriority } from '@/shared/types/item-priority';

interface ReorderableItem {
  id: string;
  priority?: ItemPriority | null;
  isDraft?: boolean;
}

interface DraggableItemCardProps {
  item: ReorderableItem;
  isOwner: boolean;
  isDragDisabled: boolean;
  hasDraftComment?: boolean;
  onDraftClick?: () => void;
  hasMixedPriorities?: boolean;
  /** Optional image element to render at the top of the card (mobile only) */
  mobileImage?: React.ReactNode;
  /** Whether this item should be highlighted (e.g., from anchor link navigation) */
  isHighlighted?: boolean;
  children: React.ReactNode;
}

export const DraggableItemCard = React.memo(function DraggableItemCard({
  item,
  isOwner,
  isDragDisabled,
  hasDraftComment = false,
  onDraftClick,
  hasMixedPriorities = false,
  mobileImage,
  isHighlighted = false,
  children,
}: DraggableItemCardProps) {
  const isDisabled = isDragDisabled || hasDraftComment;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: isDisabled || !isOwner,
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
    <div ref={setNodeRef} style={style} className="relative" id={`item-${item.id}`}>
      <Card
        className={cn(
          'border border-base-300 transition-transform transition-shadow transition-colors duration-200',
          // Dragging state
          isDragging && 'scale-[0.98] shadow-lg',
          // Highlight state (from anchor link navigation)
          isHighlighted && 'ring-2 ring-primary ring-offset-2 ring-offset-base-100 animate-pulse',
          // Draft state - subtle visual distinction
          item.isDraft && 'border-warning/50',
          // Mobile image needs overflow-hidden for rounded corners
          mobileImage && 'overflow-hidden'
        )}
      >
        {/* Draft ribbon badge - top left corner, self-clipping */}
        {item.isDraft && (
          <div className="absolute top-0 left-0 h-16 w-16 pointer-events-none z-10 overflow-hidden rounded-tl-2xl">
            <div className="absolute transform -rotate-45 bg-warning text-warning-content text-center font-bold py-0.5 left-[-30px] top-3 w-24 text-[10px] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4)]">
              draft
            </div>
          </div>
        )}
        {/* Mobile image - displays above card content on small screens */}
        {mobileImage && (
          <div className="md:hidden overflow-hidden rounded-t-2xl">
            {mobileImage}
          </div>
        )}
        <CardContent className="p-4 sm:p-6">
          <div className="flex gap-3 sm:gap-4">
            {/* Drag Handle - Only visible for owners, centered on mobile, aligned to thumbnail on desktop */}
            {isOwner && (
              <div className="flex items-center md:items-start">
                <button
                  type="button"
                  {...attributes}
                  {...(isDisabled ? {} : listeners)}
                  disabled={isDisabled}
                  onClick={hasDraftComment ? onDraftClick : undefined}
                  className={cn(
                    'text-base-content/60 flex w-6 touch-none items-center justify-center transition-colors md:mt-9',
                    isDisabled
                      ? 'cursor-not-allowed opacity-50'
                      : 'hover:text-base-content cursor-grab active:cursor-grabbing'
                  )}
                  title={
                    isDragDisabled
                      ? 'Switch to Priority sorting to reorder items'
                      : hasDraftComment
                        ? 'Submit or clear your comment draft first'
                        : 'Drag to reorder'
                  }
                  aria-label="Drag handle to reorder item"
                >
                  <GripVertical className="h-6 w-6" />
                </button>
              </div>
            )}

            {/* Item Content */}
            <div className="flex-1 min-w-0">{children}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
