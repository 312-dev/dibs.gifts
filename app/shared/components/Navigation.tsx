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
    <nav className="bg-base-200 sticky top-0 z-40 border-b shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex h-20 items-center justify-between">
          <div className="flex items-center gap-6 md:gap-12">
            {/* Mobile Menu */}
            <div className="md:hidden">
              <Menu position="bottom-start" shadow="lg" withinPortal>
                <Menu.Target>
                  <ActionIcon
                    variant="ghost"
                    size="lg"
                    className="text-muted-foreground hover:text-foreground transition-colors rounded-full"
                    aria-label="Open navigation menu"
                  >
                    <MenuIcon className="h-5 w-5" />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {navItems
                    .filter((item) => item.label !== 'Profile')
                    .map((item) => {
                      const IconComponent = item.icon;
                      return (
                        <Menu.Item
                          key={item.href}
                          onClick={() => router.push(item.href)}
                          className={cn(
                            pathname === item.href ? 'bg-primary/10 text-primary' : '',
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <IconComponent className="h-4 w-4" />
                            <span>{item.label}</span>
                          </div>
                        </Menu.Item>
                      );
                    })}
                </Menu.Dropdown>
              </Menu>
            </div>

            {/* Logo */}
            <LogoWithCursor />

            {/* Desktop Navigation */}
            <div className="hidden gap-8 md:flex">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'text-sm font-bold transition-colors relative group font-sans flex items-center gap-2',
                      pathname === item.href
                        ? 'text-primary'
                        : 'dark:text-white/70 dark:hover:text-white'
                    )}
                    style={{
                      color: pathname === item.href ? undefined : 'var(--card-foreground)',
                    }}
                  >
                    <IconComponent className="h-4 w-4" />
                    {item.label}
                    <span
                      className={cn(
                        'absolute -bottom-2 left-0 h-0.5 bg-primary transition-[width] duration-300',
                        pathname === item.href
                          ? 'w-full'
                          : 'w-0 group-hover:w-full'
                      )}
                      style={{
                        animation: pathname === item.href ? 'underline-draw 300ms ease-out forwards' : 'none'
                      }}
                    />
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3">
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
                    className={cn('relative transition-colors text-muted-foreground hover:text-foreground rounded-full', notificationsOpen && 'text-foreground')}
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
                className="hidden sm:flex text-muted-foreground hover:text-foreground transition-colors rounded-full"
                aria-label="Sign Out"
              >
                <LogOut className="h-5 w-5" />
              </ActionIcon>
            </Tooltip>

            <Link href="/account">
              <Tooltip label="Profile" position="bottom">
                <div className="cursor-pointer transition-opacity hover:opacity-80">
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
