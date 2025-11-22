'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ActionIcon, Popover, Tooltip, Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils';
import { Bell, LogOut, Menu as MenuIcon } from 'lucide-react';
import { DashboardIcon, WishlistIcon, GroupIcon, ProfileIcon } from './CardIcons';
import { NotificationActivityFeed } from './NotificationActivityFeed';
import { type ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { LogoWithCursor } from './LogoWithCursor';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { NotificationType } from '@/shared/types/notification';
import { formatDistanceToNow } from 'date-fns';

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

  // Fetch real notification data
  const { data: notificationsData } = trpc.notification.list.useQuery(
    { limit: 10, unreadOnly: false },
    { refetchInterval: 30000 } // Refetch every 30 seconds
  );
  const { data: unreadCountData } = trpc.notification.getUnreadCount.useQuery(
    undefined,
    { refetchInterval: 30000 }
  );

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
      };
    });
  }, [notificationsData]);

  const unreadCount = unreadCountData?.count ?? 0;

  // Get consistent avatar URL using the same utility as account page
  const avatarUrl = user.id ? getAvatarUrl({ ...user, id: user.id }) : user.image || '';

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { href: '/wishlists', label: 'Wishlists', icon: WishlistIcon },
    { href: '/groups', label: 'Groups', icon: GroupIcon, alsoMatchPaths: ['/events'] },
    { href: '/account', label: 'Profile', icon: ProfileIcon },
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
        <div className="relative flex h-20 items-center justify-center md:justify-between">
          <div className="flex w-full md:w-auto items-center justify-center md:justify-start md:gap-6 lg:gap-12">
            {/* Mobile Menu - absolute on mobile */}
            <div className="absolute left-4 md:relative md:hidden">
              <details className="group">
                <summary className="flex cursor-pointer items-center justify-center rounded-full p-2 text-primary-content transition-colors hover:bg-primary-content/10">
                  <MenuIcon className="h-5 w-5" />
                </summary>
                <div className="absolute left-0 top-full mt-2 w-48 rounded-lg border border-base-200 bg-base-100 shadow-lg">
                  <nav className="flex flex-col py-2">
                    {navItems
                      .filter((item) => item.label !== 'Profile')
                      .map((item) => {
                        const IconComponent = item.icon;
                        const isActive = isNavItemActive(item);
                        return (
                          <button
                            key={item.href}
                            onClick={() => router.push(item.href)}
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
                  <Link
                    key={item.href}
                    href={item.href}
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
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="absolute right-4 md:relative flex items-center gap-3">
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
                    className={cn('relative transition-colors text-primary-content/70 hover:text-primary-content hover:bg-primary-content/10 rounded-full', notificationsOpen && 'text-primary-content')}
                    aria-label="Notifications"
                    aria-haspopup="true"
                    aria-expanded={notificationsOpen}
                  >
                    <Bell className="h-5 w-5" />
                    {/* Notification badge - only show when there are unread notifications */}
                    {unreadCount > 0 && (
                      <span className="bg-error absolute top-1 right-1 h-2 w-2 animate-pulse rounded-full" />
                    )}
                  </ActionIcon>
                </Tooltip>
              </Popover.Target>
              <Popover.Dropdown className="p-0 w-80 bg-base-100 border rounded-lg">
                <div className="border-b p-4">
                  <h3 className="text-lg font-semibold">Notifications</h3>
                  <p className="text-xs text-base-content/60 mt-1">
                    {unreadCount > 0 ? `${unreadCount} new` : 'No new notifications'}
                  </p>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  <NotificationActivityFeed activities={notifications} />
                </div>
                <div className="bg-base-200/50 border-t p-3">
                  <Link
                    href="/notifications"
                    className="text-primary block text-center text-sm font-medium hover:underline"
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
                className="hidden sm:flex text-primary-content/70 hover:text-primary-content hover:bg-primary-content/10 transition-colors rounded-full"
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
