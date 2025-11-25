'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card, Avatar, Badge } from '@/shared/ui';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { ArrowRight, CheckCircle2, Cake, PartyPopper, FileText, ListTodo } from 'lucide-react';

interface WishlistRowProps {
  wishlist: {
    id: string;
    name: string;
    type: 'BIRTHDAY' | 'EVENT' | 'CUSTOM' | 'GENERAL';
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
    // Use UTC to avoid timezone shifts since birthDate is stored as UTC midnight
    const birthDate = new Date(owner.birthDate);
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // Extract birthday month/day using UTC
    const birthMonth = birthDate.getUTCMonth();
    const birthDay = birthDate.getUTCDate();

    // Get this year's birthday in UTC
    const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));

    const daysSince = Math.floor((todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince > 7) {
      eventDateToUse = new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay));
    } else {
      eventDateToUse = thisYearBirthday;
    }
  }

  // Calendar data
  let calendarData = null;
  if (eventDateToUse) {
    const daysUntil = getDaysUntil(eventDateToUse);
    const month = eventDateToUse.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    const day = eventDateToUse.getUTCDate();
    const fullYear = eventDateToUse.getUTCFullYear();
    const year = fullYear.toString().slice(-2);
    const isCurrentYear = fullYear === new Date().getFullYear();
    calendarData = { month, day, year, daysUntil, isCurrentYear };
  }

  // Type config for colors
  const typeConfig = {
    BIRTHDAY: { bg: 'bg-info/10', border: 'border-info/30', text: 'text-info', icon: Cake },
    EVENT: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: PartyPopper },
    CUSTOM: { bg: 'bg-secondary/10', border: 'border-secondary/30', text: 'text-secondary', icon: FileText },
    GENERAL: { bg: 'bg-neutral/10', border: 'border-neutral/30', text: 'text-neutral-content', icon: ListTodo },
  };

  const config = typeConfig[wishlist.type];

  if (variant === 'compact') {
    // Compact variant for event page - clean list row with subtle structure
    return (
      <Link href={`/wishlists/${wishlist.id}`} className="block w-full group">
        <div
          className={`flex items-center px-3 sm:px-4 py-3 rounded-xl border transition-all ${
            isCurrentUser
              ? 'bg-accent/5 border-accent/30 hover:bg-accent/10 hover:border-accent/40'
              : 'bg-base-100 border-base-200 hover:bg-base-50 hover:border-base-300 hover:shadow-sm'
          }`}
        >
          {/* Avatar */}
          <div className="relative shrink-0 mr-2 sm:mr-3">
            <Avatar
              src={avatarSrc}
              alt={displayName}
              fallback={avatarFallback}
              size="sm"
              className="sm:w-10 sm:h-10"
            />
            {isFullyClaimed && (
              <div className="absolute -bottom-0.5 -right-0.5 bg-success text-success-content rounded-full p-0.5">
                <CheckCircle2 className="h-3 w-3" />
              </div>
            )}
          </div>

          {/* Name and meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-semibold font-heading text-base sm:text-lg text-base-content truncate group-hover:text-accent transition-colors">
                {displayName}
              </span>
              {isCurrentUser && (
                <Badge className="badge-xs sm:badge-sm bg-accent/20 text-accent border-0 shrink-0">
                  You
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 text-sm sm:text-base text-base-content/60 flex-wrap">
              <span className="whitespace-nowrap">{items} {items === 1 ? 'item' : 'items'}</span>
              {showClaimProgress && !isCurrentUser && items > 0 && (
                <>
                  <span>·</span>
                  <span className="text-success whitespace-nowrap">{claimedItems} dibbed</span>
                </>
              )}
            </div>
          </div>

          {/* Progress indicator (for non-owners) */}
          {showClaimProgress && !isCurrentUser && items > 0 && (
            <div className="hidden sm:block w-12 mx-2 text-right">
              <span className="text-sm font-medium text-base-content/50">{claimedPercentage}%</span>
            </div>
          )}

          {/* View CTA */}
          <div className="flex items-center gap-1 text-xs sm:text-sm font-medium text-primary group-hover:text-accent transition-colors ml-1 sm:ml-2 shrink-0">
            View
            <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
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
            <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-4 py-4 flex items-center gap-3 sm:w-[45%] sm:shrink-0`}>
              {calendarData && (
                <div className="shrink-0 rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300/50 min-w-14">
                  <div className={`text-3xl font-black leading-none ${config.text}`}>
                    {calendarData.day}
                  </div>
                  <div className="text-xs font-semibold text-base-content/60 leading-tight">
                    {calendarData.month}{!calendarData.isCurrentYear && ` '${calendarData.year}`}
                  </div>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <config.icon className={`h-5 w-5 shrink-0 ${config.text}`} />
                    <h3 className="text-base font-bold leading-tight font-heading text-base-content truncate">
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
          <div className="flex-1 border-b sm:border-b-0 sm:border-r border-base-300/50 px-4 py-4 flex items-center gap-3">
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
          <div className="flex items-center justify-end gap-3 px-4 py-4 shrink-0">
            <div className={`rounded-lg ${config.bg} border ${config.border} px-3 py-2 text-center w-16`}>
              <div className={`text-xl font-black ${config.text}`}>{items}</div>
              <div className="text-xs font-semibold text-base-content/60">
                {items === 1 ? 'item' : 'items'}
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm font-semibold text-primary group-hover:text-primary/80 transition-colors whitespace-nowrap">
              View
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
