'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, Avatar, Badge } from '@/shared/ui';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { ArrowRight, Star, CheckCircle2 } from 'lucide-react';

interface WishlistRowProps {
  wishlist: {
    id: string;
    name: string;
    type: 'BIRTHDAY' | 'EVENT' | 'CUSTOM';
    event?: {
      id: string;
      name: string;
      startDate: Date;
      group?: {
        id: string;
        name: string;
        avatarUrl?: string;
      };
    };
    owner: {
      id?: string;
      email?: string;
      name?: string;
      displayName?: string;
      avatarUrl?: string;
      birthDate?: Date;
    };
  };
  // Additional data that comes from API
  itemCount?: number;
  totalItems?: number;
  claimedItems?: number;
  remainingItems?: number;
  ownerEffectiveAvatarUrl?: string;
  ownerEffectiveDisplayName?: string;
  // Context flags
  isCurrentUser?: boolean;
  showEventInfo?: boolean;
  showClaimProgress?: boolean;
  variant?: 'default' | 'compact';
}

function getDaysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export function WishlistRow({
  wishlist,
  itemCount = 0,
  totalItems,
  claimedItems = 0,
  remainingItems,
  ownerEffectiveAvatarUrl,
  ownerEffectiveDisplayName,
  isCurrentUser = false,
  showEventInfo = true,
  showClaimProgress = false,
  variant = 'default',
}: WishlistRowProps) {
  const router = useRouter();
  const items = totalItems ?? itemCount;
  const remaining = remainingItems ?? items - claimedItems;
  const claimedPercentage = items > 0 ? Math.round((claimedItems / items) * 100) : 0;
  const isFullyClaimed = claimedPercentage === 100 && items > 0;

  const group = wishlist.event?.group;
  const owner = wishlist.owner;

  // Determine avatar and name to display
  const avatarSrc = ownerEffectiveAvatarUrl || owner?.avatarUrl;
  const displayName = ownerEffectiveDisplayName || owner?.displayName || owner?.name || owner?.email || 'Unknown';
  const avatarFallback = displayName.charAt(0).toUpperCase();

  // Calculate event date for countdown
  let eventDateToUse: Date | null = null;

  if (wishlist.event?.startDate) {
    eventDateToUse = new Date(wishlist.event.startDate);
  } else if (wishlist.type === 'BIRTHDAY' && owner?.birthDate) {
    const birthDate = new Date(owner.birthDate);
    const todayForCalc = new Date();
    todayForCalc.setHours(0, 0, 0, 0);

    const thisYearBirthday = new Date(todayForCalc.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    thisYearBirthday.setHours(0, 0, 0, 0);

    const daysSince = Math.floor((todayForCalc.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince > 7) {
      eventDateToUse = new Date(todayForCalc.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
    } else {
      eventDateToUse = thisYearBirthday;
    }
  }

  // Calendar data
  let calendarData = null;
  if (eventDateToUse) {
    const daysUntil = getDaysUntil(eventDateToUse);
    const month = eventDateToUse.toLocaleDateString('en-US', { month: 'short' });
    const day = eventDateToUse.getDate();
    const year = eventDateToUse.getFullYear().toString().slice(-2);
    calendarData = { month, day, year, daysUntil };
  }

  // Type config for colors
  const typeConfig = {
    BIRTHDAY: { bg: 'bg-accent/10', border: 'border-accent/30', text: 'text-accent', icon: '🎂' },
    EVENT: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: '🎉' },
    CUSTOM: { bg: 'bg-secondary/10', border: 'border-secondary/30', text: 'text-secondary', icon: '📝' },
  };

  const config = typeConfig[wishlist.type];

  if (variant === 'compact') {
    // Compact variant for event page - simpler horizontal row
    return (
      <Link href={`/wishlists/${wishlist.id}`} className="block w-full group">
        <Card
          className={`p-0 overflow-hidden hover:shadow-lg transition-all duration-200 cursor-pointer ${
            isCurrentUser ? 'ring-2 ring-accent/50 bg-accent/5' : ''
          }`}
        >
          <div className="flex items-center">
            {/* Avatar and Name Section */}
            <div className="flex-1 px-4 py-3 flex items-center gap-3">
              {/* Star indicator for current user */}
              {isCurrentUser && (
                <Star className="h-4 w-4 text-accent fill-accent flex-shrink-0" />
              )}

              <div className="relative flex-shrink-0">
                <Avatar
                  src={avatarSrc}
                  alt={displayName}
                  fallback={avatarFallback}
                  size="default"
                  className="group-hover:ring-2 group-hover:ring-accent/30 transition-all"
                />
                {isFullyClaimed && (
                  <div className="absolute -bottom-0.5 -right-0.5 bg-success text-success-content rounded-full p-0.5">
                    <CheckCircle2 className="h-3 w-3" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base-content truncate group-hover:text-accent transition-colors">
                    {displayName}
                  </h3>
                  {isCurrentUser && (
                    <Badge className="badge-xs bg-accent/20 text-accent border-accent/30">
                      You
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-base-content/60">
                  {items} {items === 1 ? 'item' : 'items'}
                  {showClaimProgress && !isCurrentUser && items > 0 && (
                    <span className="ml-2">
                      · <span className="text-success">{claimedItems} claimed</span>
                      {remaining > 0 && <span className="text-base-content/40"> · {remaining} left</span>}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Progress indicator (for non-owners) */}
            {showClaimProgress && !isCurrentUser && items > 0 && (
              <div className="hidden sm:flex items-center px-4 border-l border-base-300/50">
                <div className="w-24">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-base-content/60">{claimedPercentage}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-base-200">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isFullyClaimed ? 'bg-success' : 'bg-gradient-to-r from-accent to-success'
                      }`}
                      style={{ width: `${claimedPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* View CTA */}
            <div className="px-4 py-3 flex items-center gap-1.5 text-sm font-medium text-primary group-hover:text-accent transition-colors">
              View
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </Card>
      </Link>
    );
  }

  // Default variant - full row with calendar (for My Wishlists page)
  return (
    <Link href={`/wishlists/${wishlist.id}`} className="block w-full group">
      <Card className="p-0 overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer">
        <div className="flex flex-col sm:flex-row items-stretch">
          {/* Left section - Calendar and Title */}
          {showEventInfo && (
            <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-6 py-4 flex items-center gap-4 sm:basis-1/2`}>
              {calendarData && (
                <div className="flex-shrink-0 rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300/50">
                  <div className={`text-3xl font-black leading-none ${config.text}`}>
                    {calendarData.day}
                  </div>
                  <div className="text-xs font-semibold text-base-content/60 leading-tight">
                    {calendarData.month} &apos;{calendarData.year}
                  </div>
                </div>
              )}
              <div className="flex-1 min-w-0 sm:flex-shrink">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{config.icon}</span>
                    <h3 className="text-lg font-bold leading-tight font-heading text-base-content truncate">
                      {wishlist.event ? wishlist.event.name : wishlist.name}
                    </h3>
                  </div>
                  {eventDateToUse && (
                    <div className="text-xs font-semibold text-base-content">
                      <AnimatedCountdown targetDate={eventDateToUse} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Middle section - Owner/Group info */}
          <div className="flex-1 border-b sm:border-b-0 sm:border-r border-base-300/50 px-6 py-4 flex items-center gap-3">
            {wishlist.event && group ? (
              <div
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(`/groups/${group.id}`);
                }}
                className="flex items-center gap-3 w-full hover:opacity-80 transition-opacity cursor-pointer"
              >
                <Avatar
                  src={group.avatarUrl || avatarSrc}
                  alt={group.name}
                  fallback={group.name.charAt(0).toUpperCase()}
                  size="default"
                  className="flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-base-content/60 font-semibold uppercase tracking-wide">
                    Group
                  </div>
                  <p className="text-sm font-bold text-base-content truncate">
                    {group.name}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 w-full">
                <Avatar
                  src={avatarSrc}
                  alt={displayName}
                  fallback={avatarFallback}
                  size="default"
                  className="flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-base-content/60 font-semibold uppercase tracking-wide">
                    Personal
                  </div>
                  <p className="text-sm font-bold text-base-content truncate">
                    Your wishlist
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right section - Items count and CTA */}
          <div className="flex items-center gap-4 px-6 py-4 sm:flex-shrink-0">
            <div className={`rounded-lg ${config.bg} border ${config.border} px-4 py-2.5 text-center min-w-[80px]`}>
              <div className={`text-2xl font-black ${config.text}`}>{items}</div>
              <div className="text-xs font-semibold text-base-content/60">
                {items === 1 ? 'item' : 'items'}
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-semibold text-primary group-hover:text-primary/80 transition-colors whitespace-nowrap">
              View
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
