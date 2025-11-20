'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { Button, ActionIcon, Popover, Menu, Tooltip, Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils';
import { Bell, LogOut, User, Menu as MenuIcon } from 'lucide-react';
import { DashboardIcon, WishlistIcon, GroupIcon, ProfileIcon } from './CardIcons';
import { NotificationActivityFeed } from './NotificationActivityFeed';
import { type ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { LogoWithCursor } from './LogoWithCursor';
import { getAvatarUrl } from '@/lib/utils/avatar';

interface NavigationProps {
  user: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: 'thumbs' | 'avataaars' | 'bottts' | 'lorelei';
    avatarSeed?: string | null;
    profileColor?: string | null;
  };
}

const mockNotifications: ActivityItemData[] = [
  {
    id: 'notif1',
    type: 'group_invite',
    actor: { name: 'John Adams', avatar: 'JA' },
    action: 'invited you to join',
    subject: 'Holiday Planning Group',
    timestamp: 'Today',
  },
  {
    id: 'notif2',
    type: 'member_joined',
    actor: { name: 'Sarah Adams', avatar: 'SA' },
    action: 'joined',
    subject: 'Christmas Planning',
    context: 'with 3 items in their wishlist',
    timestamp: '2 hours ago',
  },
  {
    id: 'notif3',
    type: 'item_added',
    actor: { name: 'Mom Adams', avatar: 'MA' },
    action: 'added',
    subject: 'Perfume Gift Set',
    context: 'to her birthday wishlist',
    timestamp: '5 hours ago',
  },
  {
    id: 'notif4',
    type: 'dib',
    actor: { name: 'Gray Adams', avatar: 'GA' },
    action: 'dibs on',
    subject: 'Blue Wireless Headphones',
    context: 'from Christmas 2024',
    timestamp: '1 day ago',
  },
  {
    id: 'notif5',
    type: 'comment',
    actor: { name: 'Uncle Bob', avatar: 'UB' },
    action: 'commented on',
    subject: 'Christmas 2024',
    context: '"This looks amazing!"',
    timestamp: '1 day ago',
  },
];

export const Navigation = React.memo(function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Get consistent avatar URL using the same utility as account page
  const avatarUrl = getAvatarUrl(user);

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
    { href: '/wishlists', label: 'Wishlists', icon: WishlistIcon },
    { href: '/groups', label: 'Groups', icon: GroupIcon },
    { href: '/account', label: 'Profile', icon: ProfileIcon },
  ];

  return (
    <nav className="sticky top-0 z-40 bg-primary shadow-xl">
      <div className="container mx-auto px-4">
        <div className="relative flex h-20 items-center justify-center md:justify-between">
          <div className="flex w-full md:w-auto items-center justify-center md:justify-start md:gap-6 lg:gap-12">
            {/* Mobile Menu - absolute on mobile */}
            <div className="absolute left-4 md:relative md:hidden">
              <details className="group">
                <summary className="flex cursor-pointer items-center justify-center rounded-full p-2 text-white transition-colors hover:bg-white/10">
                  <MenuIcon className="h-5 w-5" />
                </summary>
                <div className="absolute left-0 top-full mt-2 w-48 rounded-lg border border-base-200 bg-base-100 shadow-lg">
                  <nav className="flex flex-col py-2">
                    {navItems
                      .filter((item) => item.label !== 'Profile')
                      .map((item) => {
                        const IconComponent = item.icon;
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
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
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'text-sm font-bold transition-colors relative group font-sans flex items-center gap-2',
                      isActive
                        ? 'text-white'
                        : 'text-white/70 hover:text-white'
                    )}
                  >
                    <IconComponent className="h-4 w-4" />
                    {item.label}
                    <span
                      className={cn(
                        'absolute -bottom-2 left-0 h-0.5 bg-white transition-[width] duration-300',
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
                    className={cn('relative transition-colors text-white/70 hover:text-white hover:bg-white/10 rounded-full', notificationsOpen && 'text-white')}
                    aria-label="Notifications"
                    aria-haspopup="true"
                    aria-expanded={notificationsOpen}
                  >
                    <Bell className="h-5 w-5" />
                    {/* Notification badge */}
                    <span className="bg-destructive absolute top-1 right-1 h-2 w-2 animate-pulse rounded-full" />
                  </ActionIcon>
                </Tooltip>
              </Popover.Target>
              <Popover.Dropdown className="p-0 w-80 bg-base-100 border rounded-lg">
                <div className="border-b p-4">
                  <h3 className="text-lg font-semibold">Notifications</h3>
                  <p className="text-xs text-base-content/60 mt-1">{mockNotifications.length} new</p>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  <NotificationActivityFeed activities={mockNotifications} />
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
                className="hidden sm:flex text-white/70 hover:text-white hover:bg-white/10 transition-colors rounded-full"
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
