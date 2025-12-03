'use client';

import { useState, useMemo, useCallback } from 'react';
import {
  DragEndEvent,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { ItemPriority } from '@/shared/types/item-priority';

// Generic item interface - just needs id, priority, and sortOrder for drag logic
export interface DraggableItem {
  id: string;
  priority: ItemPriority;
  sortOrder: number;
  // Allow any additional properties
  [key: string]: unknown;
}

export interface UseDragAndDropOptions<T extends DraggableItem> {
  wishlistId: string;
  items: T[] | undefined;
  enabled?: boolean;
  onReorderSuccess?: () => void;
  // Optional: filter out items (e.g., hide claimed items)
  filterItem?: (item: T) => boolean;
  // Optional: sort items within priority groups
  sortItems?: (a: T, b: T) => number;
  // Optional: callback to collapse comments when drag starts
  onDragStart?: () => void;
}

export interface UseDragAndDropReturn<T extends DraggableItem> {
  // Sensors (preconfigured)
  sensors: ReturnType<typeof useSensors>;

  // Drag state
  activeItemId: string | null;
  activeItem: T | undefined;

  // Handlers for DndContext
  handleDragStart: (event: DragStartEvent) => void;
  handleDragEnd: (event: DragEndEvent) => Promise<void>;
  handleDragCancel: () => void;
  handleDragOver: () => void;

  // Computed data for rendering
  sortedItems: T[];
  itemsByPriority: Record<ItemPriority, T[]>;

  // Helper: check if multiple priorities have items
  hasMixedPriorities: boolean;

  // Loading state
  isReordering: boolean;
}

export function useDragAndDrop<T extends DraggableItem>({
  wishlistId,
  items,
  enabled = true,
  onReorderSuccess,
  filterItem,
  sortItems,
  onDragStart,
}: UseDragAndDropOptions<T>): UseDragAndDropReturn<T> {
  // Drag state
  const [activeItemId, setActiveItemId] = useState<string | null>(null);

  // Reorder mutation
  const reorderItems = trpc.item.reorderItems.useMutation();

  // Configure sensors for drag-and-drop (long-press for mobile)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts (prevents accidental drags)
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 500, // 500ms long-press for mobile
        tolerance: 5, // Allow 5px movement during long-press
      },
    })
  );

  // Group items by priority
  const itemsByPriority = useMemo(() => {
    const grouped: Record<ItemPriority, T[]> = {
      HIGH: [],
      MEDIUM: [],
      LOW: [],
    };

    if (!items || !enabled) return grouped;

    // Filter items if a filter function is provided
    const filteredItems = filterItem ? items.filter(filterItem) : items;

    // Group by priority
    filteredItems.forEach((item) => {
      const priority = item.priority || 'MEDIUM';
      if (grouped[priority]) {
        grouped[priority].push(item);
      }
    });

    // Sort each priority group
    Object.keys(grouped).forEach((priority) => {
      grouped[priority as ItemPriority].sort((a, b) => {
        // Use custom sort if provided
        if (sortItems) {
          return sortItems(a, b);
        }
        // Default: sort by sortOrder
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
    });

    return grouped;
  }, [items, enabled, filterItem, sortItems]);

  // Create sorted items array (all items in priority order)
  const sortedItems = useMemo(
    () => [...itemsByPriority.HIGH, ...itemsByPriority.MEDIUM, ...itemsByPriority.LOW],
    [itemsByPriority]
  );

  // Check if items have mixed priorities (to show/hide region borders)
  const hasMixedPriorities = useMemo(
    () =>
      (itemsByPriority.HIGH.length > 0 ? 1 : 0) +
        (itemsByPriority.MEDIUM.length > 0 ? 1 : 0) +
        (itemsByPriority.LOW.length > 0 ? 1 : 0) >
      1,
    [itemsByPriority]
  );

  // Get the currently dragged item
  const activeItem = useMemo(() => {
    if (!activeItemId) return undefined;
    return sortedItems.find((item) => item.id === activeItemId);
  }, [activeItemId, sortedItems]);

  // Drag handlers
  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      // Call optional callback (e.g., to collapse comments)
      onDragStart?.();
      setActiveItemId(event.active.id as string);
    },
    [onDragStart]
  );

  const handleDragOver = useCallback(() => {
    // Track drag over events - could be used for visual feedback in the future
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveItemId(null);

      if (!over) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      // Find the active item
      const draggedItem = sortedItems.find((item) => item.id === activeId);
      if (!draggedItem) return;

      // Determine target priority
      let targetPriority: ItemPriority = draggedItem.priority;
      let targetIndex = 0;

      // Check if dropped over a priority region
      if (overId.startsWith('priority-')) {
        targetPriority = overId.replace('priority-', '') as ItemPriority;
        targetIndex = 0; // Add to start of region
      } else {
        // Dropped over another item
        const overItem = sortedItems.find((item) => item.id === overId);
        if (!overItem) return;

        targetPriority = overItem.priority;

        // Find the index within the priority group
        const itemsInPriority = itemsByPriority[targetPriority];
        const overIndex = itemsInPriority.findIndex((item) => item.id === overId);
        const activeIndex = itemsInPriority.findIndex((item) => item.id === activeId);

        if (draggedItem.priority === targetPriority) {
          // Same priority, reorder
          if (activeIndex === overIndex) return; // No change
          targetIndex = overIndex;
        } else {
          // Different priority, insert at over position
          targetIndex = overIndex;
        }
      }

      // Call the reorder mutation
      try {
        await reorderItems.mutateAsync({
          wishlistId,
          itemId: activeId,
          newPriority: targetPriority,
          newIndex: targetIndex,
        });
        onReorderSuccess?.();
        notifications.success('Item reordered!');
      } catch (error) {
        notifications.error('Failed to reorder item', error);
      }
    },
    [sortedItems, itemsByPriority, wishlistId, reorderItems, onReorderSuccess]
  );

  const handleDragCancel = useCallback(() => {
    setActiveItemId(null);
  }, []);

  return {
    // Sensors
    sensors,

    // Drag state
    activeItemId,
    activeItem,

    // Handlers
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    handleDragOver,

    // Computed data
    sortedItems,
    itemsByPriority,
    hasMixedPriorities,

    // Loading state
    isReordering: reorderItems.isPending,
  };
}
