'use client';

import Link from 'next/link';
import { Card, Avatar, Badge } from '@/shared/ui';
import { Gift, Sparkles } from 'lucide-react';
import { formatRelativeTime } from '@/shared/lib/date-utils';

interface WishlistGridCardProps {
  wishlist: {
    id: string;
    name: string;
    type: 'BIRTHDAY' | 'EVENT' | 'CUSTOM' | 'GENERAL';
    updatedAt?: Date;
  };
  totalItems: number;
  claimedItems: number;
  remainingItems: number;
  lastItemDate: Date | null;
  ownerEffectiveAvatarUrl?: string;
  ownerEffectiveDisplayName?: string;
  isCurrentUser: boolean;
  hasNewItems: boolean;
  onNavigate?: () => void;
}

export function WishlistGridCard({
  wishlist,
  totalItems,
  claimedItems,
  ownerEffectiveAvatarUrl,
  ownerEffectiveDisplayName,
  isCurrentUser,
  hasNewItems,
  lastItemDate,
  onNavigate,
}: WishlistGridCardProps) {
  const displayName = ownerEffectiveDisplayName || 'Unknown';
  const avatarFallback = displayName.charAt(0).toUpperCase();
  const claimedPercentage = totalItems > 0 ? Math.round((claimedItems / totalItems) * 100) : 0;
  const isFullyClaimed = claimedPercentage === 100 && totalItems > 0;
  const remaining = totalItems - claimedItems;

  // Determine the "last updated" display - use lastItemDate if available, otherwise wishlist.updatedAt
  const lastUpdated = lastItemDate || wishlist.updatedAt;

  return (
    <Link
      href={`/wishlists/${wishlist.id}`}
      className="block w-full h-full group"
      onClick={onNavigate}
    >
      <Card
        className={`relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 h-full flex flex-col ${
          isCurrentUser
            ? 'bg-accent/5 border-accent/30 hover:border-accent/50'
            : 'bg-base-200 border-base-300 hover:border-primary/30'
        }`}
      >
        {/* Updated banner at top */}
        {lastUpdated && (
          <div className="bg-base-300/50 px-3 py-1.5 text-xs text-base-content/70 flex items-center justify-center gap-1.5 border-b border-base-300 relative">
            <span>Updated {formatRelativeTime(lastUpdated)}</span>
            {/* New items indicator */}
            {hasNewItems && !isCurrentUser && (
              <span className="absolute right-2 top-1/2 -translate-y-1/2 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
              </span>
            )}
          </div>
        )}

        <div className="p-4 flex flex-col items-center text-center gap-3 flex-1">
          {/* Large Avatar with progress ring */}
          <div className="relative">
            {/* Progress ring around avatar */}
            <svg className="wishlist-card-progress-ring dib-progress-ring absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] -rotate-90">
              {/* Background circle */}
              <circle
                cx="50%"
                cy="50%"
                r="calc(50% - 2px)"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                className="text-base-300"
              />
              {/* Progress circle */}
              {totalItems > 0 && (
                <circle
                  cx="50%"
                  cy="50%"
                  r="calc(50% - 2px)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${claimedPercentage * 2.51} 251`}
                  className={isFullyClaimed ? 'text-success' : 'text-primary'}
                />
              )}
            </svg>
            <Avatar
              src={ownerEffectiveAvatarUrl}
              alt={displayName}
              fallback={avatarFallback}
              size="xl"
              className="relative z-10"
            />
            {isFullyClaimed && (
              <div className="wishlist-card-fully-claimed absolute -bottom-1 -right-1 z-20 bg-success text-success-content rounded-full p-1 ring-2 ring-base-100">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            )}
          </div>

          {/* Name */}
          <div className="w-full">
            <div className="flex items-center justify-center gap-1.5">
              <h3 className="font-heading font-bold text-lg text-base-content truncate group-hover:text-primary transition-colors">
                {displayName}
              </h3>
              {isCurrentUser && (
                <Badge className="badge-xs bg-accent/20 text-accent border-0 shrink-0">
                  You
                </Badge>
              )}
            </div>
          </div>

          {/* Stats section */}
          <div className="w-full flex-1 flex flex-col justify-center items-center">
            {/* Icon + count on one line */}
            <div className="flex items-center gap-2">
              <Gift className={`h-5 w-5 ${totalItems > 0 ? 'text-primary' : 'text-base-content/30'}`} />
              <span className={`text-2xl font-bold ${totalItems > 0 ? 'text-base-content' : 'text-base-content/30'}`}>
                {totalItems}
              </span>
            </div>
            {/* Label */}
            <span className="text-sm text-base-content/50">
              {totalItems === 1 ? 'gift' : 'gifts'}
            </span>

            {/* Dib stats for non-owners */}
            {!isCurrentUser && totalItems > 0 && (
              <div className="dib-count-display flex items-center gap-2 text-sm mt-2">
                <span className={`font-semibold ${isFullyClaimed ? 'text-success' : claimedItems > 0 ? 'text-primary' : 'text-base-content/50'}`}>
                  {claimedItems} dibbed
                </span>
                <span className="text-base-content/30">·</span>
                <span className="text-base-content/60">
                  {remaining} left
                </span>
              </div>
            )}
          </div>
        </div>
      </Card>
    </Link>
  );
}
