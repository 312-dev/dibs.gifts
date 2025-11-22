'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';

interface SpendingRecipient {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  totalSpent: number;
  itemCount: number;
  wishlistId: string;
  percentage: number;
  color: string;
}

interface SpendingRatioBarProps {
  totalEventSpending: number;
  spendingByRecipient: SpendingRecipient[];
  eventId: string;
  compact?: boolean;
  className?: string;
}

/**
 * SpendingRatioBar - Visualizes the current user's spending distribution across recipients
 * Shows a horizontal stacked bar with segments for each person they've bought gifts for.
 * Hovering reveals the person's name and amount; clicking navigates to their wishlist.
 */
export function SpendingRatioBar({
  totalEventSpending,
  spendingByRecipient,
  eventId,
  compact = false,
  className,
}: SpendingRatioBarProps) {
  const router = useRouter();

  const isEmpty = spendingByRecipient.length === 0;

  const handleSegmentClick = (wishlistId: string) => {
    router.push(`/wishlists/${wishlistId}`);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  if (compact) {
    return (
      <div className={cn('w-full', className)}>
        {/* Compact bar - wrapper without overflow hidden for tooltips */}
        <div className="relative h-3 w-full">
          {/* Background track */}
          <div className="absolute inset-0 rounded-full bg-base-200" />
          {/* Segments */}
          <div className="relative flex h-full w-full">
            {isEmpty ? (
              <div className="h-full w-full" />
            ) : (
              spendingByRecipient.map((recipient, index) => (
                <div
                  key={recipient.userId}
                  className="tooltip tooltip-top h-full"
                  data-tip={`${recipient.displayName}: ${formatCurrency(recipient.totalSpent)} (${recipient.itemCount} ${recipient.itemCount === 1 ? 'item' : 'items'})`}
                  style={{
                    width: `${recipient.percentage}%`,
                    minWidth: recipient.percentage > 0 ? '4px' : '0',
                  }}
                >
                  <button
                    onClick={() => handleSegmentClick(recipient.wishlistId)}
                    className={cn(
                      'h-full w-full transition-opacity hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1',
                      index === 0 && 'rounded-l-full',
                      index === spendingByRecipient.length - 1 && 'rounded-r-full'
                    )}
                    style={{ backgroundColor: recipient.color }}
                    aria-label={`${recipient.displayName}: ${formatCurrency(recipient.totalSpent)}`}
                  />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('', className)}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">Your Spending Distribution</span>
        <span className="text-sm text-base-content/60">
          Total: {formatCurrency(totalEventSpending)}
        </span>
      </div>
      {/* Main stacked bar - wrapper without overflow hidden for tooltips */}
      {!isEmpty && (
        <div className="relative h-6 w-full">
          {/* Background track */}
          <div className="absolute inset-0 rounded-full bg-base-200" />
          {/* Segments */}
          <div className="relative flex h-full w-full">
            {spendingByRecipient.map((recipient, index) => (
              <div
                key={recipient.userId}
                className="tooltip tooltip-top h-full"
                data-tip={`${recipient.displayName}: ${formatCurrency(recipient.totalSpent)} (${recipient.itemCount} ${recipient.itemCount === 1 ? 'item' : 'items'})`}
                style={{
                  width: `${recipient.percentage}%`,
                  minWidth: recipient.percentage > 0 ? '8px' : '0',
                }}
              >
                <button
                  onClick={() => handleSegmentClick(recipient.wishlistId)}
                  className={cn(
                    'h-full w-full transition-all hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1',
                    index === 0 && 'rounded-l-full',
                    index === spendingByRecipient.length - 1 && 'rounded-r-full'
                  )}
                  style={{ backgroundColor: recipient.color }}
                  aria-label={`${recipient.displayName}: ${formatCurrency(recipient.totalSpent)}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state - greyed out dummy bar with hover tooltip */}
      {isEmpty && (
        <div className="group relative cursor-help">
          {/* Dummy greyed out bar */}
          <div className="relative h-6 w-full opacity-40">
            <div className="absolute inset-0 flex h-full w-full">
              <div className="h-full rounded-l-full bg-base-content/20" style={{ width: '35%' }} />
              <div className="h-full bg-base-content/15" style={{ width: '25%' }} />
              <div className="h-full bg-base-content/25" style={{ width: '20%' }} />
              <div className="h-full rounded-r-full bg-base-content/10" style={{ width: '20%' }} />
            </div>
          </div>
          {/* Tooltip text - appears on hover */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-xs text-base-content/60 bg-base-100/80 px-2 py-0.5 rounded">
              Dib items to see spending breakdown
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
