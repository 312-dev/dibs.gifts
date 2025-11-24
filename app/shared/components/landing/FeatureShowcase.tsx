'use client';

import React, { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { WishlistRow } from '@/shared/components/WishlistRow';
import { AvatarStack } from '@/shared/ui';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { Heart, Users, Check, Gift, ExternalLink, PartyPopper, Home } from 'lucide-react';
import { generateAvatar } from '@/lib/utils/avatar';

type Tab = 'wishlists' | 'groups' | 'dibs' | 'events';

const tabs: { id: Tab; label: string; icon: React.ElementType; description: string }[] = [
  { id: 'wishlists', label: 'Wishlists', icon: Heart, description: 'Your lists for birthdays, holidays, or whenever. Share with your group so they know what to get.' },
  { id: 'groups', label: 'Groups', icon: Users, description: 'A private space for family or friends. See everyone\'s lists and coordinate gifts.' },
  { id: 'dibs', label: 'Dibs', icon: Check, description: 'Claim items so nobody buys the same thing. Mark when you\'ve purchased.' },
  { id: 'events', label: 'Events', icon: Gift, description: 'Countdowns, gift tracking, and everyone\'s wishlists in one place.' },
];

// --- Mock Data for Real Components ---

const mockOwner = {
  id: 'user-1',
  name: 'Sarah Chen',
  displayName: 'Sarah',
  avatarUrl: generateAvatar('sarah-chen', 'thumbs'),
  email: 'sarah@example.com',
};

const mockGroup = {
  id: 'group-1',
  name: 'Chen Family',
  avatarUrl: generateAvatar('chen-family-group', 'bottts'),
};

const mockMembers = [
  { id: '1', displayName: 'Mom', email: 'mom@example.com', avatarUrl: generateAvatar('mom-chen', 'thumbs') },
  { id: '2', displayName: 'Dad', email: 'dad@example.com', avatarUrl: generateAvatar('dad-chen', 'thumbs') },
  { id: '3', displayName: 'Sarah', email: 'sarah@example.com', avatarUrl: generateAvatar('sarah-chen', 'thumbs') },
  { id: '4', displayName: 'Mike', email: 'mike@example.com', avatarUrl: generateAvatar('mike-chen', 'thumbs') },
  { id: '5', displayName: 'Emma', email: 'emma@example.com', avatarUrl: generateAvatar('emma-chen', 'thumbs') },
];

const mockUpcomingEvents = [
  {
    id: 'event-1',
    name: 'Christmas Morning',
    icon: '🎄',
    startDate: new Date('2025-12-25'),
    wishCount: 32,
    dibbedCount: 21,
    members: mockMembers,
  },
  {
    id: 'event-2',
    name: "Mom's 60th Birthday",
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
    eventLabel: "Dad's Birthday",
    price: 249,
    quantity: 1,
    purchased: true,
    dibbedAt: new Date('2025-10-12T10:00:00Z'),
  },
  {
    id: 'd-2',
    itemName: 'Apple Watch Series 9',
    ownerLabel: "Mom's wishlist",
    eventLabel: 'Group Gift Exchange',
    price: 399,
    quantity: 1,
    purchased: false,
    dibbedAt: new Date('2025-11-02T09:00:00Z'),
  },
  {
    id: 'd-3',
    itemName: 'LEGO Icons Flower Bouquet',
    ownerLabel: "Emma's wishlist",
    eventLabel: 'Christmas Morning',
    price: 59,
    quantity: 1,
    purchased: false,
    dibbedAt: new Date('2025-11-10T14:00:00Z'),
  },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);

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

const WishlistsPreview = () => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 select-none pointer-events-none">
    <div>
      <WishlistRow
        wishlist={{
          id: 'w-1',
          name: "My Birthday List",
          type: 'BIRTHDAY',
          owner: { ...mockOwner, birthDate: new Date('1990-12-15') },
        }}
        itemCount={12}
        claimedItems={3}
        totalItems={12}
        ownerEffectiveDisplayName="Sarah"
        ownerEffectiveAvatarUrl={mockOwner.avatarUrl}
        isCurrentUser={true}
        showEventInfo={true}
      />
    </div>
    <div className="opacity-90">
      <WishlistRow
        wishlist={{
          id: 'w-2',
          name: "Christmas 2025",
          type: 'EVENT',
          event: {
            id: 'e-1',
            name: 'Christmas',
            startDate: new Date('2025-12-25'),
            group: mockGroup,
          },
          owner: mockOwner,
        }}
        itemCount={8}
        claimedItems={0}
        totalItems={8}
        ownerEffectiveDisplayName="Sarah"
        ownerEffectiveAvatarUrl={mockOwner.avatarUrl}
        isCurrentUser={true}
        showEventInfo={true}
      />
    </div>
    <div className="opacity-80">
      <WishlistRow
        wishlist={{
          id: 'w-3',
          name: "Home Office Upgrades",
          type: 'GENERAL',
          owner: mockOwner,
        }}
        itemCount={5}
        claimedItems={2}
        totalItems={5}
        ownerEffectiveDisplayName="Sarah"
        ownerEffectiveAvatarUrl={mockOwner.avatarUrl}
        isCurrentUser={true}
        showEventInfo={true}
      />
    </div>
  </div>
);

const GroupsPreview = () => (
  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="bg-base-100 rounded-xl p-6 border border-base-300 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Home className="h-7 w-7 text-primary" />
          </div>
          <h4 className="font-heading text-xl font-bold text-base-content">Chen Family</h4>
        </div>
        <button className="btn btn-sm btn-outline">Settings</button>
      </div>

      <div className="mb-5">
        <div className="flex items-center gap-4">
          <AvatarStack members={mockMembers} size="md" />
          <span className="text-sm text-base-content/50">+ 2 pending</span>
        </div>
      </div>

      <div className="flex items-center justify-between p-4 bg-base-200/50 rounded-xl border border-base-200">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🎄</span>
          <div>
            <span className="font-bold text-base-content block">Christmas Exchange</span>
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
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 select-none pointer-events-none">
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
  <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500 select-none pointer-events-none">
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

  return (
    <section className="py-16 px-4 bg-base-200/30">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-5xl font-black font-heading text-base-content mb-4">
            A quick peek inside the app
          </h2>
          <p className="text-lg md:text-xl text-base-content/60 max-w-2xl mx-auto">
            Preview the same wishlist, group, dibs, and event views your crew uses to stay organized.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-4">
          <div className="tabs tabs-box bg-base-100 p-1.5 rounded-2xl shadow-sm border border-base-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`tab h-10 px-6 rounded-xl transition-all duration-300 gap-2 font-bold ${
                  activeTab === tab.id
                    ? 'bg-primary text-primary-content shadow-md'
                    : 'hover:bg-base-200 text-base-content/60'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Feature Description */}
        <div className="text-center mb-8 min-h-12">
          <p className="text-base text-base-content/70 max-w-xl mx-auto animate-in fade-in duration-300" key={activeTab}>
            {tabs.find((t) => t.id === activeTab)?.description}
          </p>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            {/* Decorative background blob */}
            <div className="absolute -inset-4 bg-linear-to-r from-primary/20 via-secondary/20 to-accent/20 rounded-4xl blur-2xl opacity-50 -z-10" />
            
            <Card className="bg-base-100/80 backdrop-blur-sm border-base-200 shadow-xl">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  {tabs.find((t) => t.id === activeTab)?.icon &&
                    React.createElement(tabs.find((t) => t.id === activeTab)!.icon, {
                      className: 'w-5 h-5 text-primary',
                    })}
                  {tabs.find((t) => t.id === activeTab)?.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 min-h-[360px] sm:min-h-[420px]">
                {renderContent()}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
};
