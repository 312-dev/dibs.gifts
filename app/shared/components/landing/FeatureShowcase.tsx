'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Card, CardContent } from '@/shared/ui/card';
import { AvatarStack, Avatar, Badge } from '@/shared/ui';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { Heart, Users, Check, Gift, ExternalLink, PartyPopper, Home, Play, Pause, ChevronLeft, ChevronRight, Sparkles, Cake, ListTodo } from 'lucide-react';
import { generateAvatar } from '@/lib/utils/avatar';
import { formatCurrency } from '@/lib/utils/currency';
import { cn } from '@/lib/utils/cn';
import { getNextBirthdayDate } from '@/shared/lib/date-utils';

type Tab = 'wishlists' | 'groups' | 'dibs' | 'events';

const tabs: { id: Tab; label: string; icon: React.ElementType; description: string }[] = [
  { id: 'wishlists', label: 'Wishlists', icon: Heart, description: 'Your lists for birthdays, holidays, or whenever. Share with your group so they know what to get.' },
  { id: 'groups', label: 'Groups', icon: Users, description: 'A private space for family or friends. See everyone\'s lists and coordinate gifts.' },
  { id: 'dibs', label: 'Dibs', icon: Check, description: 'Dib items so nobody buys the same thing. Mark when you\'ve purchased.' },
  { id: 'events', label: 'Events', icon: Gift, description: 'Countdowns, gift tracking, and everyone\'s wishlists in one place.' },
];

// --- Mock Data for Preview Components ---
// Using obviously generic/fictional names to make it clear this is a demo

const mockOwner = {
  id: 'user-1',
  name: 'Alex Example',
  displayName: 'Alex',
  avatarUrl: generateAvatar('alex-example', 'thumbs'),
  email: 'alex@example.com',
};

const mockGroup = {
  id: 'group-1',
  name: 'The Johnsons',
  avatarUrl: generateAvatar('johnson-family-group', 'bottts'),
};

const mockMembers = [
  { id: '1', displayName: 'Mom', email: 'mom@example.com', avatarUrl: generateAvatar('demo-mom', 'thumbs') },
  { id: '2', displayName: 'Dad', email: 'dad@example.com', avatarUrl: generateAvatar('demo-dad', 'thumbs') },
  { id: '3', displayName: 'Alex', email: 'alex@example.com', avatarUrl: generateAvatar('alex-example', 'thumbs') },
  { id: '4', displayName: 'Sam', email: 'sam@example.com', avatarUrl: generateAvatar('demo-sam', 'thumbs') },
  { id: '5', displayName: 'Jordan', email: 'jordan@example.com', avatarUrl: generateAvatar('demo-jordan', 'thumbs') },
];

const mockUpcomingEvents = [
  {
    id: 'event-1',
    name: 'Holiday Gift Exchange',
    icon: '🎁',
    startDate: new Date('2025-12-25'),
    wishCount: 32,
    dibbedCount: 21,
    members: mockMembers,
  },
  {
    id: 'event-2',
    name: "Birthday Celebration",
    icon: '🎂',
    startDate: new Date('2025-03-04'),
    wishCount: 18,
    dibbedCount: 11,
    members: mockMembers.slice(0, 4),
  },
];

const mockPastEvents = [
  {
    id: 'event-3',
    name: 'Summer Reunion',
    icon: '☀️',
    startDate: new Date('2024-07-14'),
    wishCount: 27,
    dibbedCount: 24,
    members: mockMembers.slice(0, 3),
  },
];

const mockDibs = [
  {
    id: 'd-1',
    itemName: 'Noise-Canceling Headphones',
    ownerLabel: "Dad's wishlist",
    eventLabel: "Birthday",
    price: 249,
    quantity: 1,
    purchased: true,
    dibbedAt: new Date('2025-10-12T10:00:00Z'),
  },
  {
    id: 'd-2',
    itemName: 'Fitness Tracker',
    ownerLabel: "Mom's wishlist",
    eventLabel: 'Gift Exchange',
    price: 199,
    quantity: 1,
    purchased: false,
    dibbedAt: new Date('2025-11-02T09:00:00Z'),
  },
  {
    id: 'd-3',
    itemName: 'LEGO Flower Bouquet',
    ownerLabel: "Jordan's wishlist",
    eventLabel: 'Holiday',
    price: 59,
    quantity: 1,
    purchased: false,
    dibbedAt: new Date('2025-11-10T14:00:00Z'),
  },
];

const dibStrikethroughStyle = `
  @keyframes landingStrikethrough {
    from {
      background-size: 0 2px;
    }
    to {
      background-size: 100% 2px;
    }
  }
  .landing-strike {
    display: inline-block;
    width: fit-content;
    background-image: linear-gradient(to right, currentColor, currentColor);
    background-repeat: no-repeat;
    background-position: 0 50%;
    background-size: 100% 2px;
    animation: landingStrikethrough 0.6s ease-out forwards;
  }
`;

// --- Preview Components ---

// Mock wishlist data that matches the actual wishlists page structure
const mockWishlists = [
  {
    id: 'w-1',
    name: 'My Birthday',
    type: 'BIRTHDAY' as const,
    itemCount: 12,
    owner: { ...mockOwner, birthDate: new Date('1990-12-15') },
  },
  {
    id: 'w-2',
    name: 'Holiday Wishlist',
    type: 'EVENT' as const,
    itemCount: 8,
    event: {
      id: 'e-1',
      name: 'Holiday Gift Exchange',
      icon: '🎁',
      startDate: new Date('2025-12-25'),
      group: mockGroup,
    },
    owner: mockOwner,
  },
  {
    id: 'w-3',
    name: 'Home Office Upgrades',
    type: 'GENERAL' as const,
    itemCount: 5,
    owner: mockOwner,
  },
];

const typeConfig = {
  BIRTHDAY: { bg: 'bg-info/10', border: 'border-info/30', text: 'text-info', icon: Cake },
  EVENT: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: PartyPopper },
  GENERAL: { bg: 'bg-neutral/10', border: 'border-neutral/30', text: 'text-neutral-content', icon: ListTodo },
};

const WishlistsPreview = () => (
  <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 select-none">
    {mockWishlists.map((wishlist, index) => {
      const config = typeConfig[wishlist.type];
      const group = wishlist.event?.group;
      const owner = wishlist.owner;

      // Calculate calendar data
      let calendarData = null;
      let eventDateToUse: Date | null = null;

      if (wishlist.event?.startDate) {
        eventDateToUse = new Date(wishlist.event.startDate);
      } else if (wishlist.type === 'BIRTHDAY' && 'birthDate' in owner && owner.birthDate) {
        eventDateToUse = getNextBirthdayDate(owner.birthDate);
      }

      if (eventDateToUse) {
        const month = eventDateToUse.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
        const day = eventDateToUse.getUTCDate();
        const fullYear = eventDateToUse.getUTCFullYear();
        const year = fullYear.toString().slice(-2);
        const isCurrentYear = fullYear === new Date().getFullYear();
        calendarData = { month, day, year, isCurrentYear };
      }

      const avatarSrc = group ? group.avatarUrl : owner.avatarUrl;
      const avatarAlt = group?.name || owner.displayName || 'User';
      const avatarFallback = avatarAlt.charAt(0).toUpperCase();

      return (
        <div
          key={wishlist.id}
          style={{ opacity: 1 - index * 0.1 }}
        >
          <Card className="p-0 overflow-hidden">
            <div className="flex flex-col sm:flex-row items-stretch">
              {/* Header section - Calendar and Title */}
              <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 sm:w-[45%] sm:shrink-0`}>
                {calendarData && (
                  <div className="shrink-0 rounded-lg bg-base-100/60 px-2.5 sm:px-3 py-1.5 sm:py-2 text-center border border-base-300/50 w-16 sm:w-20">
                    <div className={`text-2xl sm:text-3xl font-black leading-none ${config.text}`}>
                      {calendarData.day}
                    </div>
                    <div className="text-xs font-semibold text-base-content/60 leading-tight">
                      {calendarData.month}{!calendarData.isCurrentYear && ` '${calendarData.year}`}
                    </div>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col gap-1 sm:gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {wishlist.event?.icon ? (
                        <span className="text-xl sm:text-2xl leading-none">{wishlist.event.icon}</span>
                      ) : (
                        <config.icon className={`h-5 w-5 sm:h-6 sm:w-6 ${config.text}`} />
                      )}
                      <h3 className="text-base sm:text-lg font-bold leading-tight font-heading text-base-content">
                        {wishlist.event ? wishlist.event.name : wishlist.name}
                      </h3>
                      <Badge className="badge-xs bg-accent/20 text-accent border-accent/30 shrink-0">
                        You
                      </Badge>
                    </div>
                    {eventDateToUse && (
                      <div className="text-xs font-semibold text-base-content">
                        <AnimatedCountdown targetDate={eventDateToUse} />
                      </div>
                    )}
                  </div>
                </div>
                {/* Items count - mobile only */}
                <div className={`sm:hidden shrink-0 rounded-lg ${config.bg} border ${config.border} px-3 py-1.5 text-center`}>
                  <div className={`text-lg font-black ${config.text}`}>{wishlist.itemCount}</div>
                  <div className="text-xs font-semibold text-base-content/60">
                    {wishlist.itemCount === 1 ? 'item' : 'items'}
                  </div>
                </div>
              </div>

              {/* Middle + Right sections */}
              <div className="flex items-center sm:flex-1">
                {/* Owner/Group info */}
                <div className="flex-1 sm:w-[55%] border-r border-base-300/50 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
                  <Avatar
                    src={avatarSrc}
                    alt={avatarAlt}
                    fallback={avatarFallback}
                    size="sm"
                    className="shrink-0 sm:w-10 sm:h-10"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-base-content/60 font-semibold uppercase tracking-wide">
                      {group ? 'Group' : 'Personal'}
                    </div>
                    <p className="text-sm font-bold text-base-content truncate">
                      {group ? group.name : 'Your wishlist'}
                    </p>
                  </div>
                </div>

                {/* Items count (desktop) */}
                <div className="shrink-0 flex items-center px-4 sm:px-6 py-3 sm:py-4">
                  <div className={`hidden sm:block rounded-lg ${config.bg} border ${config.border} px-4 py-2.5 text-center min-w-20`}>
                    <div className={`text-2xl font-black ${config.text}`}>{wishlist.itemCount}</div>
                    <div className="text-xs font-semibold text-base-content/60">
                      {wishlist.itemCount === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      );
    })}
  </div>
);

const GroupsPreview = () => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 select-none">
    <div className="bg-base-100 rounded-xl p-6 border border-base-300 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Home className="h-7 w-7 text-primary" />
          </div>
          <h4 className="font-heading text-xl font-bold text-base-content">The Johnsons</h4>
        </div>
        <button className="btn btn-sm btn-outline pointer-events-none">Settings</button>
      </div>

      <div className="mb-5">
        <div className="flex items-center gap-4">
          <AvatarStack members={mockMembers} size="md" />
          <span className="text-sm text-base-content/50">+ 2 pending</span>
        </div>
      </div>

      <div className="flex items-center justify-between p-4 bg-base-200/50 rounded-xl border border-base-200">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎁</span>
          <div>
            <span className="font-bold text-base-content block">Holiday Gift Exchange</span>
            <span className="text-xs text-base-content/60">Dec 25</span>
          </div>
        </div>
        <div className="badge badge-neutral font-mono">33 days</div>
      </div>
    </div>
  </div>
);

const DibsPreview = () => {
  const purchasedTotal = mockDibs.filter((dib) => dib.purchased).reduce((sum, dib) => sum + dib.price * dib.quantity, 0);
  const unpurchasedTotal = mockDibs.filter((dib) => !dib.purchased).reduce((sum, dib) => sum + dib.price * dib.quantity, 0);
  const purchasedCount = mockDibs.filter((dib) => dib.purchased).length;
  const unpurchasedCount = mockDibs.length - purchasedCount;
  const height = mockDibs.length * 96;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 select-none">
      <style>{dibStrikethroughStyle}</style>
      <div className="rounded-[28px] border border-base-300 bg-base-200 shadow-xl overflow-hidden">
        <div className="p-6 pb-4 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Gift className="h-5 w-5 text-primary" />
            </div>
            <h4 className="font-heading text-xl font-bold text-base-content">My Dibs</h4>
          </div>
          <div className="text-sm text-right text-base-content/60 leading-tight">
            <p>
              Purchased <span className="font-semibold text-base-content">({purchasedCount})</span>: <span>{formatCurrency(purchasedTotal)}</span>
            </p>
            <p>
              Unpurchased <span className="font-semibold text-base-content">({unpurchasedCount})</span>: <span>{formatCurrency(unpurchasedTotal)}</span>
            </p>
            <p className="text-base font-bold text-base-content border-t border-base-content/20 mt-2 pt-2">
              Total: <span>{formatCurrency(purchasedTotal + unpurchasedTotal)}</span>
            </p>
          </div>
        </div>

        <div className="px-6 pb-4 text-xs text-base-content/50 flex items-center gap-2">
          <Check className="h-3 w-3 text-success" />
          <span>Showing purchased</span>
        </div>

        <div className="relative">
          <div className="absolute inset-0 pointer-events-none">
            {mockDibs.map((_, index) => (
              <div key={`line-${index}`} className="h-24 border-b border-base-content/10" />
            ))}
          </div>
          <div
            className="absolute left-14 top-0 w-0.5 bg-linear-to-b from-error via-error/50 to-base-content/10"
            style={{ height: `${height}px` }}
          />
          <div className="relative z-10">
            {mockDibs.map((dib) => {
              const isChecked = dib.purchased;
              return (
                <div key={dib.id} className="relative h-24 flex items-center px-6">
                  <div className="absolute left-0 w-14 flex items-center justify-center">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm checkbox-primary pointer-events-none"
                      checked={isChecked}
                      readOnly
                    />
                  </div>
                  <div className="ml-12 flex-1 min-w-0">
                    <div
                      className={`transition-colors duration-200 ${isChecked ? 'text-base-content/50 landing-strike' : ''}`}
                      style={{ fontFamily: 'Caveat, cursive' }}
                    >
                      <p className="text-2xl font-semibold leading-snug text-base-content">
                        {dib.itemName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-base-content/70">
                      <span className="inline-flex items-center gap-1 text-primary-content/90">
                        {dib.ownerLabel}
                        <ExternalLink className="h-3 w-3" />
                      </span>
                      <span className="text-base-content/50">·</span>
                      <span>{dib.eventLabel}</span>
                      <span className="text-base-content/50">·</span>
                      <span>dibbed {formatDistanceToNow(dib.dibbedAt, { addSuffix: true })}</span>
                    </div>
                  </div>
                  <div className="ml-4 text-right">
                    <p className="text-xl font-semibold text-base-content">
                      {formatCurrency(dib.price)}
                    </p>
                    {dib.quantity > 1 && (
                      <p className="text-xs text-base-content/60">x{dib.quantity}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

type LandingEvent = {
  id: string;
  name: string;
  icon?: string;
  startDate: Date;
  wishCount: number;
  dibbedCount: number;
  members: typeof mockMembers;
};

const LandingEventCard = ({ event, variant }: { event: LandingEvent; variant: 'upcoming' | 'past' }) => {
  const eventDate = event.startDate;
  const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = eventDate.getUTCDate();
  const fullYear = eventDate.getUTCFullYear();
  const year = fullYear.toString().slice(-2);
  const isCurrentYear = fullYear === new Date().getFullYear();
  const dibbedPercent = event.wishCount ? Math.round((event.dibbedCount / event.wishCount) * 100) : 0;
  const isUpcoming = variant === 'upcoming';

  return (
    <Card
      className={`p-0 overflow-hidden flex flex-col h-full transition-all duration-300 ${
        isUpcoming
          ? 'bg-accent/5 border-accent/30 hover:shadow-xl hover:-translate-y-1'
          : 'bg-neutral/20 border-neutral/40 opacity-90 hover:opacity-100'
      }`}
    >
      <div className={`${isUpcoming ? 'bg-accent/10 border-accent/30' : 'bg-neutral/10 border-neutral/40'} border-b px-6 py-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2 flex-1">
            <div className="flex items-center gap-2">
              {event.icon ? (
                <span className="text-2xl" aria-hidden>
                  {event.icon}
                </span>
              ) : (
                <PartyPopper className={`h-6 w-6 ${isUpcoming ? 'text-accent' : 'text-base-content/60'}`} />
              )}
              <h3 className="text-lg font-bold leading-tight font-heading text-base-content">{event.name}</h3>
            </div>
            {isUpcoming ? (
              <div className="text-xs font-semibold text-accent">
                <AnimatedCountdown targetDate={eventDate} />
              </div>
            ) : (
              <div className="text-xs font-semibold text-base-content/60">
                Ended {formatDistanceToNow(eventDate, { addSuffix: true })}
              </div>
            )}
          </div>
          <div className="rounded-lg bg-base-100/70 px-3 py-2 text-center border border-base-300">
            <div className={`text-3xl font-black leading-none ${isUpcoming ? 'text-accent' : 'text-base-content/70'}`}>{day}</div>
            <div className="text-xs font-semibold text-base-content/60 leading-tight">
              {month}{!isCurrentYear && ` '${year}`}
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 px-6 py-4">
        <div className="flex items-center gap-3">
          {event.members && event.members.length > 0 && <AvatarStack members={event.members} maxVisible={4} size="xs" />}
          <div className="flex items-center gap-2 text-base-content/70">
            <Gift className={`h-4 w-4 ${isUpcoming ? 'text-accent' : 'text-base-content/60'}`} />
            <span className={`font-bold ${isUpcoming ? 'text-accent' : 'text-base-content/70'}`}>{event.wishCount}</span>
            <span className="text-sm">{event.wishCount === 1 ? 'gift' : 'gifts'}</span>
            {event.wishCount > 0 && (
              <span className="text-base-content/50 text-sm">· {dibbedPercent}% dibbed</span>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const EventsPreview = () => (
  <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500 select-none">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {mockUpcomingEvents.map((event) => (
        <LandingEventCard key={event.id} event={event} variant="upcoming" />
      ))}
    </div>

    <div className="space-y-3">
      <p className="text-sm text-base-content/50">Past</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mockPastEvents.map((event) => (
          <LandingEventCard key={event.id} event={event} variant="past" />
        ))}
      </div>
    </div>
  </div>
);

export const FeatureShowcase = () => {
  const [activeTab, setActiveTab] = useState<Tab>('wishlists');
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const goToNext = useCallback(() => {
    const currentIndex = tabs.findIndex((t) => t.id === activeTab);
    const nextIndex = (currentIndex + 1) % tabs.length;
    setActiveTab(tabs[nextIndex].id);
  }, [activeTab]);

  const goToPrev = useCallback(() => {
    const currentIndex = tabs.findIndex((t) => t.id === activeTab);
    const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    setActiveTab(tabs[prevIndex].id);
  }, [activeTab]);

  // Auto-rotate carousel every 6 seconds
  useEffect(() => {
    if (!isAutoPlaying || isPaused) return;

    const interval = setInterval(goToNext, 6000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, isPaused, goToNext]);

  const renderContent = () => {
    switch (activeTab) {
      case 'wishlists':
        return <WishlistsPreview />;
      case 'groups':
        return <GroupsPreview />;
      case 'dibs':
        return <DibsPreview />;
      case 'events':
        return <EventsPreview />;
    }
  };

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab);

  return (
    <section className="py-12 sm:py-20 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header with "Interactive Preview" badge */}
        <div className="text-center mb-6 sm:mb-10">
          <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-3 sm:px-4 py-1.5 sm:py-2 rounded-full mb-4 sm:mb-6 border border-accent/20">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="text-xs sm:text-sm font-semibold">Interactive Preview</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-black font-heading text-base-content mb-3 sm:mb-4">
            See how it works
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-base-content/60 max-w-2xl mx-auto px-2">
            Explore a demo of the features your group will use to coordinate gifts and avoid duplicates.
          </p>
        </div>

        {/* Feature carousel controls - simplified on mobile */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          {/* Navigation arrows */}
          <button
            onClick={goToPrev}
            className="btn btn-circle btn-xs sm:btn-sm btn-ghost"
            aria-label="Previous feature"
          >
            <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Dot indicators */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {tabs.map((tab, idx) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'h-2 sm:h-2.5 rounded-full transition-all duration-300',
                  idx === currentTabIndex
                    ? 'w-6 sm:w-8 bg-primary'
                    : 'w-2 sm:w-2.5 bg-base-300 hover:bg-base-content/30'
                )}
                aria-label={`Go to ${tab.label}`}
              />
            ))}
          </div>

          <button
            onClick={goToNext}
            className="btn btn-circle btn-xs sm:btn-sm btn-ghost"
            aria-label="Next feature"
          >
            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          {/* Play/pause button - hidden on mobile for simplicity */}
          <button
            onClick={() => setIsAutoPlaying(!isAutoPlaying)}
            className={cn(
              'btn btn-circle btn-xs sm:btn-sm hidden sm:flex',
              isAutoPlaying ? 'btn-ghost' : 'btn-outline'
            )}
            aria-label={isAutoPlaying ? 'Pause auto-play' : 'Start auto-play'}
          >
            {isAutoPlaying ? <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        </div>

        {/* Tabs (also clickable) - more compact on mobile */}
        <div className="flex justify-center mb-3 sm:mb-4">
          <div className="tabs tabs-box bg-base-100 p-1 sm:p-1.5 rounded-xl sm:rounded-2xl shadow-sm border border-base-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setIsAutoPlaying(false); // Stop auto-play when user manually selects
                }}
                className={cn(
                  'tab h-8 sm:h-10 px-3 sm:px-6 rounded-lg sm:rounded-xl transition-all duration-300 gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm cursor-pointer',
                  activeTab === tab.id
                    ? 'bg-primary text-primary-content shadow-md'
                    : 'hover:bg-base-200 text-base-content/60'
                )}
              >
                <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Feature Description - hidden on mobile to save space */}
        <div className="hidden sm:block text-center mb-8 min-h-12">
          <p className="text-base text-base-content/70 max-w-xl mx-auto animate-in fade-in duration-300" key={activeTab}>
            {tabs.find((t) => t.id === activeTab)?.description}
          </p>
        </div>

        {/* Content with device mockup frame */}
        <div className="max-w-4xl mx-auto">
          <div
            className="relative"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            {/* Decorative background blob - smaller on mobile */}
            <div className="absolute -inset-2 sm:-inset-4 bg-linear-to-r from-primary/20 via-secondary/20 to-accent/20 rounded-3xl sm:rounded-4xl blur-xl sm:blur-2xl opacity-50 -z-10" />

            {/* Device frame wrapper - simpler on mobile */}
            <div className="rounded-2xl sm:rounded-3xl border-2 sm:border-4 border-base-300 bg-base-300 shadow-xl sm:shadow-2xl overflow-hidden">
              {/* Browser-style header bar - hidden on mobile */}
              <div className="hidden sm:flex bg-base-300 px-4 py-2 items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-error/60" />
                  <div className="w-3 h-3 rounded-full bg-warning/60" />
                  <div className="w-3 h-3 rounded-full bg-success/60" />
                </div>
                <div className="flex-1 flex justify-center">
                  <div className="bg-base-200 rounded-lg px-4 py-1 text-xs text-base-content/50 font-mono flex items-center gap-2">
                    <span className="text-success">🔒</span>
                    dib.gifts/demo
                  </div>
                </div>
                <div className="w-16" /> {/* Spacer for symmetry */}
              </div>

              {/* Content area */}
              <Card className="bg-base-100 border-0 rounded-none shadow-none cursor-not-allowed">
                <div className="p-3 sm:p-4 pb-2 flex items-center justify-between border-b border-base-200">
                  <div className="flex items-center gap-2 text-base sm:text-lg font-bold">
                    {tabs.find((t) => t.id === activeTab)?.icon &&
                      React.createElement(tabs.find((t) => t.id === activeTab)!.icon, {
                        className: 'w-4 h-4 sm:w-5 sm:h-5 text-primary',
                      })}
                    {tabs.find((t) => t.id === activeTab)?.label}
                  </div>
                  <span className="badge badge-outline badge-xs sm:badge-sm text-base-content/50">
                    Example
                  </span>
                </div>
                <CardContent className="p-3 sm:p-6 pt-3 sm:pt-4 min-h-[320px] sm:min-h-[420px]">
                  <div className="pointer-events-none">
                    {renderContent()}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        {/* Help text - smaller on mobile */}
        <p className="text-center text-xs sm:text-sm text-base-content/50 mt-4 sm:mt-6 px-4">
          This is a preview with sample data. Your real wishlists will look just like this!
        </p>
      </div>
    </section>
  );
};
