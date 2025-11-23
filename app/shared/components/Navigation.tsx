'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ActionIcon, Popover, Tooltip, Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils';
import { Bell, Gift, LogOut, Menu as MenuIcon, Minus, Plus } from 'lucide-react';
import { DashboardIcon, WishlistIcon, GroupIcon } from './CardIcons';
import { NotificationActivityFeed } from './NotificationActivityFeed';
import { type ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { LogoWithCursor } from './LogoWithCursor';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { NotificationType } from '@/shared/types/notification';
import { formatDistanceToNow } from 'date-fns';
import { useZoom } from '@/lib/hooks/useZoom';
import { getNavigationDirection } from '@/lib/hooks/usePageTransition';

interface NavigationProps {
  user: {
    id?: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: 'thumbs' | 'avataaars' | 'bottts' | 'lorelei';
    avatarSeed?: string | null;
  };
}

// Map notification types to ActivityItemData types
const notificationTypeToActivityType = (type: NotificationType): ActivityItemData['type'] => {
  switch (type) {
    case NotificationType.GROUP_INVITE:
      return 'group_invite';
    case NotificationType.NEW_MEMBER_JOINED:
      return 'member_joined';
    case NotificationType.OFFLIST_IDEA_ADDED:
      return 'item_added';
    case NotificationType.ITEM_CLAIMED:
    case NotificationType.DIB_REVEALED:
      return 'dib';
    case NotificationType.ITEM_COMMENT:
      return 'comment';
    default:
      return 'action';
  }
};

// Parse notification message to extract actor, action, subject, context
const parseNotificationMessage = (
  notification: { type: NotificationType; title: string; message: string; metadata?: Record<string, unknown> }
): { actor: { name: string; avatar?: string }; action: string; subject?: string; context?: string } => {
  const metadata = notification.metadata || {};
  const actorName = (metadata.actorName as string) || 'Someone';

  switch (notification.type) {
    case NotificationType.GROUP_INVITE:
      return {
        actor: { name: actorName },
        action: 'invited you to join',
        subject: (metadata.groupName as string) || notification.title,
      };
    case NotificationType.NEW_MEMBER_JOINED:
      return {
        actor: { name: actorName },
        action: 'joined',
        subject: (metadata.groupName as string) || 'your group',
      };
    case NotificationType.OFFLIST_IDEA_ADDED:
      return {
        actor: { name: actorName },
        action: 'suggested',
        subject: (metadata.itemName as string) || 'an item',
        context: 'for your wishlist',
      };
    case NotificationType.ITEM_CLAIMED:
      return {
        actor: { name: actorName },
        action: 'called dibs on',
        subject: (metadata.itemName as string) || 'an item',
        context: metadata.ownerName ? `from ${metadata.ownerName}'s wishlist` : undefined,
      };
    case NotificationType.ITEM_COMMENT:
      return {
        actor: { name: actorName },
        action: 'commented on',
        subject: (metadata.itemName as string) || 'an item',
      };
    case NotificationType.GROUP_DISBANDED:
      return {
        actor: { name: 'System' },
        action: 'The group',
        subject: (metadata.groupName as string) || 'a group',
        context: 'was deleted',
      };
    case NotificationType.SUPER_ADMIN_ASSIGNED:
      return {
        actor: { name: 'System' },
        action: 'You are now an admin of',
        subject: (metadata.groupName as string) || 'a group',
      };
    case NotificationType.EVENT_STARTING:
      return {
        actor: { name: 'Reminder' },
        action: 'Event starting soon:',
        subject: (metadata.eventName as string) || 'an event',
      };
    case NotificationType.DIB_REVEALED:
      return {
        actor: { name: actorName },
        action: 'saw that you dibbed',
        subject: (metadata.itemName as string) || 'an item',
      };
    default:
      return {
        actor: { name: 'System' },
        action: notification.title,
        subject: notification.message,
      };
  }
};

export const Navigation = React.memo(function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { zoom, increaseZoom, decreaseZoom, canIncrease, canDecrease } = useZoom();

  // Handle navigation with transition using View Transitions API
  const handleNavigation = (href: string) => {
    const direction = getNavigationDirection(pathname, href);

    // Check if View Transitions API is supported
    if (document.startViewTransition) {
      // Set direction as a CSS custom property for the transition
      document.documentElement.dataset.transitionDirection = direction;

      document.startViewTransition(() => {
        router.push(href);
      });
    } else {
      // Fallback: just navigate
      router.push(href);
    }
  };

  // Fetch real notification data
  const { data: notificationsData } = trpc.notification.list.useQuery(
    { limit: 10, unreadOnly: false },
    { refetchInterval: 30000 } // Refetch every 30 seconds
  );
  const { data: unreadCountData } = trpc.notification.getUnreadCount.useQuery(
    undefined,
    { refetchInterval: 30000 }
  );

  // Fetch pending group invites count
  const { data: pendingInvites } = trpc.group.listPendingInvitesForUser.useQuery(
    undefined,
    { refetchInterval: 30000 }
  );
  const pendingInvitesCount = pendingInvites?.length ?? 0;

  // Fetch active dibs count (unpurchased dibs on upcoming events)
  const { data: activeDibsData } = trpc.dib.getActiveDibsCount.useQuery(
    undefined,
    { refetchInterval: 60000 } // Refetch every minute
  );
  const activeDibsCount = activeDibsData?.count ?? 0;

  // Transform notifications to ActivityItemData format
  const notifications: ActivityItemData[] = useMemo(() => {
    if (!notificationsData) return [];

    return notificationsData.map((notification) => {
      const parsed = parseNotificationMessage(notification);
      return {
        id: notification.id,
        type: notificationTypeToActivityType(notification.type),
        actor: parsed.actor,
        action: parsed.action,
        subject: parsed.subject,
        context: parsed.context,
        timestamp: formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true }),
        priority: notification.priority as 'LOW' | 'MEDIUM' | 'HIGH',
        isRead: notification.isRead,
      };
    });
  }, [notificationsData]);

  const unreadCount = unreadCountData?.count ?? 0;
  // Total badge count includes both unread notifications and pending invites
  const totalBadgeCount = unreadCount + pendingInvitesCount;

  // Get consistent avatar URL using the same utility as account page
  const avatarUrl = user.id ? getAvatarUrl({ ...user, id: user.id }) : user.image || '';

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { href: '/wishlists', label: 'Wishlists', icon: WishlistIcon },
    { href: '/groups', label: 'Groups', icon: GroupIcon, alsoMatchPaths: ['/events'] },
  ];

  // Helper to check if a nav item is active
  const isNavItemActive = (item: typeof navItems[0]) => {
    if (pathname === item.href || pathname.startsWith(item.href + '/')) {
      return true;
    }
    // Check additional paths that should highlight this nav item
    if (item.alsoMatchPaths) {
      return item.alsoMatchPaths.some(path => pathname === path || pathname.startsWith(path + '/'));
    }
    return false;
  };

  return (
    <nav className="sticky top-0 z-40 bg-primary shadow-xl">
      <div className="container mx-auto px-4">
        <div className="relative flex h-20 items-center justify-between">
          <div className="flex items-center gap-2 md:gap-6 lg:gap-12">
            {/* Mobile Menu */}
            <div className="md:hidden">
              <details className="group">
                <summary className="flex cursor-pointer items-center justify-center rounded-full p-2 text-primary-content transition-colors hover:bg-primary-content/10">
                  <MenuIcon className="h-5 w-5" />
                </summary>
                <div className="absolute left-0 top-full mt-2 w-48 rounded-lg border border-base-200 bg-base-100 shadow-lg">
                  <nav className="flex flex-col py-2">
                    {navItems.map((item) => {
                        const IconComponent = item.icon;
                        const isActive = isNavItemActive(item);
                        return (
                          <button
                            key={item.href}
                            onClick={() => handleNavigation(item.href)}
                            className={cn(
                              'flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors',
                              isActive
                                ? 'bg-primary/15 text-primary'
                                : 'text-base-content hover:bg-base-200'
                            )}
                          >
                            <IconComponent className="h-4 w-4" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                  </nav>
                </div>
              </details>
            </div>

            {/* Logo - centered on mobile */}
            <LogoWithCursor />

            {/* Desktop Navigation */}
            <div className="hidden gap-8 md:flex md:items-center">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = isNavItemActive(item);
                return (
                  <button
                    key={item.href}
                    onClick={() => handleNavigation(item.href)}
                    className={cn(
                      'text-sm font-bold transition-colors relative group font-sans flex items-center gap-2',
                      isActive
                        ? 'text-primary-content'
                        : 'text-primary-content/70 hover:text-primary-content'
                    )}
                  >
                    <IconComponent className="h-4 w-4" />
                    {item.label}
                    <span
                      className={cn(
                        'absolute -bottom-2 left-0 h-0.5 bg-primary-content transition-[width] duration-300',
                        isActive
                          ? 'w-full'
                          : 'w-0 group-hover:w-full'
                      )}
                      style={{
                        animation: isActive ? 'underline-draw 300ms ease-out forwards' : 'none'
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Text Size Controls */}
            <div className="hidden lg:flex items-center gap-1 rounded-full bg-primary-content/10 px-1 py-0.5">
              <Tooltip label="Decrease text size" position="bottom">
                <button
                  onClick={decreaseZoom}
                  disabled={!canDecrease}
                  className={cn(
                    'flex items-center justify-center h-7 w-7 rounded-full text-xs font-bold transition-colors',
                    canDecrease
                      ? 'text-primary-content hover:bg-primary-content/20'
                      : 'text-primary-content/30 cursor-not-allowed'
                  )}
                  aria-label="Decrease text size"
                >
                  <Minus className="h-3.5 w-3.5" />
                  <span className="sr-only">A</span>
                </button>
              </Tooltip>
              <span className="text-xs font-medium text-primary-content/70 min-w-10 text-center">
                {zoom}%
              </span>
              <Tooltip label="Increase text size" position="bottom">
                <button
                  onClick={increaseZoom}
                  disabled={!canIncrease}
                  className={cn(
                    'flex items-center justify-center h-7 w-7 rounded-full text-xs font-bold transition-colors',
                    canIncrease
                      ? 'text-primary-content hover:bg-primary-content/20'
                      : 'text-primary-content/30 cursor-not-allowed'
                  )}
                  aria-label="Increase text size"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="sr-only">A</span>
                </button>
              </Tooltip>
            </div>

            {/* My Dibs shopping cart */}
            <Tooltip label="My Dibs" position="bottom">
              <Link
                href="/dashboard#my-dibs"
                className="relative"
                onClick={(e) => {
                  // If already on dashboard, scroll to section instead of navigation
                  if (pathname === '/dashboard') {
                    e.preventDefault();
                    const dibsSection = document.getElementById('my-dibs');
                    if (dibsSection) {
                      dibsSection.scrollIntoView({ behavior: 'smooth' });
                    }
                  }
                }}
              >
                <ActionIcon
                  variant="ghost"
                  size="lg"
                  className="relative transition-colors text-primary-content/70 hover:text-primary-content hover:bg-primary-content/10 hover:border-primary-content/20 rounded-full"
                  aria-label={`My Dibs${activeDibsCount > 0 ? ` - ${activeDibsCount} items` : ''}`}
                >
                  <Gift className="h-5 w-5" />
                  {activeDibsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-error text-[10px] font-bold text-error-content">
                      {activeDibsCount > 99 ? '99+' : activeDibsCount}
                    </span>
                  )}
                </ActionIcon>
              </Link>
            </Tooltip>

            {/* Notifications dropdown */}
            <Popover
              position="bottom-end"
              shadow="lg"
              withinPortal
              opened={notificationsOpen}
              onChange={setNotificationsOpen}
            >
              <Popover.Target>
                <Tooltip label="Notifications" position="bottom">
                  <ActionIcon
                    variant="ghost"
                    size="lg"
                    className={cn('relative transition-colors text-primary-content/70 hover:text-primary-content hover:bg-primary-content/10 hover:border-primary-content/20 rounded-full', notificationsOpen && 'text-primary-content')}
                    aria-label="Notifications"
                    aria-haspopup="true"
                    aria-expanded={notificationsOpen}
                  >
                    <Bell className="h-5 w-5" />
                    {/* Notification badge - show when there are unread notifications or pending invites */}
                    {totalBadgeCount > 0 && (
                      <span className="bg-error absolute top-1 right-1 h-2 w-2 animate-pulse rounded-full" />
                    )}
                  </ActionIcon>
                </Tooltip>
              </Popover.Target>
              <Popover.Dropdown className="p-0 w-80 bg-base-100 border border-base-200 rounded-xl shadow-xl overflow-hidden">
                <div className="px-4 py-3 bg-base-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-base-content">Notifications</h3>
                    {totalBadgeCount > 0 && (
                      <span className="badge badge-primary badge-sm">{totalBadgeCount} new</span>
                    )}
                  </div>
                </div>
                {/* Pending Group Invites Section */}
                {pendingInvitesCount > 0 && (
                  <div className="border-b border-base-200">
                    <div className="px-4 py-2 bg-primary/5">
                      <span className="text-xs font-bold uppercase tracking-wide text-primary">
                        Pending Invites ({pendingInvitesCount})
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto">
                      {pendingInvites?.slice(0, 3).map((invite) => (
                        <Link
                          key={invite.id}
                          href="/groups"
                          className="flex items-center gap-3 px-4 py-2 hover:bg-base-200/50 transition-colors"
                          onClick={() => setNotificationsOpen(false)}
                        >
                          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-sm">
                            {invite.groupName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-base-content truncate">{invite.groupName}</p>
                            <p className="text-xs text-base-content/60">From {invite.invitedBy}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                    {pendingInvitesCount > 3 && (
                      <Link
                        href="/groups"
                        className="block px-4 py-2 text-xs text-center text-primary hover:bg-primary/5"
                        onClick={() => setNotificationsOpen(false)}
                      >
                        View all {pendingInvitesCount} invites
                      </Link>
                    )}
                  </div>
                )}
                <div className="max-h-80 overflow-y-auto">
                  <NotificationActivityFeed activities={notifications} />
                </div>
                <div className="border-t border-base-200 p-2">
                  <Link
                    href="/notifications"
                    className="btn btn-ghost btn-sm w-full text-primary hover:bg-primary/10"
                    onClick={() => setNotificationsOpen(false)}
                  >
                    View all notifications
                  </Link>
                </div>
              </Popover.Dropdown>
            </Popover>

            <Tooltip label="Sign Out" position="bottom">
              <ActionIcon
                onClick={() => signOut({ callbackUrl: '/auth/signin' })}
                variant="ghost"
                size="lg"
                className="hidden sm:flex text-primary-content/70 hover:text-primary-content hover:bg-primary-content/10 hover:border-primary-content/20 transition-colors rounded-full"
                aria-label="Sign Out"
              >
                <LogOut className="h-5 w-5" />
              </ActionIcon>
            </Tooltip>

            <Link href="/account">
              <Tooltip label="Profile" position="bottom">
                <div className="cursor-pointer transition-all hover:opacity-80 hover:bg-white/10 rounded-full p-1">
                  <Avatar
                    src={avatarUrl}
                    alt={user.name || 'Profile'}
                    fallback={user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?'}
                    size="sm"
                  />
                </div>
              </Tooltip>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
});
