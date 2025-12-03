'use client';

import { Button } from '@/shared/ui';

export type SortBy = 'priority' | 'price-low' | 'price-high';

interface ItemListControlsProps {
  title?: string;
  canManageItems: boolean;
  onAddItem: () => void;
  sortBy: SortBy;
  onSortChange: (sort: SortBy) => void;
  hideClaimedItems: boolean;
  onHideClaimedChange: (hide: boolean) => void;
  showHideClaimedToggle: boolean;
  showSortControls?: boolean;
  hideAddButton?: boolean;
}

export function ItemListControls({
  title = 'Items',
  canManageItems,
  onAddItem,
  sortBy,
  onSortChange,
  hideClaimedItems,
  onHideClaimedChange,
  showHideClaimedToggle,
  showSortControls = true,
  hideAddButton = false,
}: ItemListControlsProps) {
  return (
    <div className="mb-6 space-y-3">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-base-content">{title}</h2>
        {canManageItems && !hideAddButton && (
          <Button onClick={onAddItem}>+ Add Item</Button>
        )}
      </div>

      {/* Controls row */}
      {(showSortControls || showHideClaimedToggle) && (
        <div className="flex items-center gap-4 flex-wrap">
          {showSortControls && (
            <label className="flex items-center gap-2">
              <span className="text-sm text-base-content/60">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortBy)}
                className="select select-sm select-bordered text-sm"
              >
                <option value="priority">Priority</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </label>
          )}
          {showHideClaimedToggle && (
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideClaimedItems}
                onChange={(e) => onHideClaimedChange(e.target.checked)}
                className="toggle toggle-sm toggle-primary"
              />
              <span className="text-sm text-base-content/70">
                {hideClaimedItems ? 'Showing available' : 'Showing all'}
              </span>
            </label>
          )}
        </div>
      )}
    </div>
  );
}
