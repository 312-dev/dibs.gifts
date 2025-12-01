'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ActionIcon, Popover, Tooltip, Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils';
import { getPossessive } from '@/lib/utils/wishlist-name';
import { Bell, ShoppingCart, LogOut, Menu as MenuIcon, Minus, Plus, X, Settings, ChevronDown, Users, FileEdit, EyeOff, Eye, Heart } from 'lucide-react';
import { DashboardIcon, WishlistIcon, GroupIcon } from './CardIcons';
import { NotificationActivityFeed } from './NotificationActivityFeed';
import { type ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { LogoWithCursor } from './LogoWithCursor';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { NotificationType } from '@/shared/types/notification';
import { formatDistanceToNow } from 'date-fns';
import { useZoom } from '@/lib/hooks/useZoom';
import { usePageVisibility } from '@/lib/hooks/usePageVisibility';
import { usePeekProofMode } from '@/lib/hooks/usePeekProofMode';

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
    case NotificationType.DIB_REVEALED:
      return 'dib_revealed';
    case NotificationType.ITEM_COMMENT:
      return 'comment';
    default:
      return 'action';
  }
};

// Parse notification message to extract actor, action, subject, context
const parseNotificationMessage = (
  notification: { type: NotificationType; title: string; message: string; metadata?: Record<string, unknown> }
): { actor: { name: string; avatar?: string }; action: string; subject?: string; subjectLink?: string; context?: string; contextLink?: string } => {
  const metadata = notification.metadata || {};
  const actorName = (metadata.actorName as string) || 'Someone';

  // Use actionUrl from metadata as the default link
  const actionUrl = metadata.actionUrl as string | undefined;
  const groupUrl = metadata.groupId ? `/groups/${metadata.groupId}` : undefined;
  const wishlistUrl = actionUrl || (metadata.wishlistId ? `/wishlists/${metadata.wishlistId}` : undefined);
  const eventUrl = actionUrl || (metadata.eventId ? `/events/${metadata.eventId}` : undefined);

  switch (notification.type) {
    case NotificationType.GROUP_INVITE:
      return {
        actor: { name: actorName },
        action: 'invited you to join',
        subject: (metadata.groupName as string) || notification.title,
        subjectLink: groupUrl || '/groups',
      };
    case NotificationType.NEW_MEMBER_JOINED:
      return {
        actor: { name: actorName },
        action: 'joined',
        subject: (metadata.groupName as string) || 'your group',
        subjectLink: groupUrl,
      };
    case NotificationType.OFFLIST_IDEA_ADDED:
      return {
        actor: { name: actorName },
        action: 'suggested',
        subject: (metadata.itemName as string) || 'an item',
        subjectLink: wishlistUrl,
        context: 'for your wishlist',
      };
    case NotificationType.ITEM_CLAIMED:
      return {
        actor: { name: actorName },
        action: 'dibbed',
        subject: (metadata.itemName as string) || 'an item',
        subjectLink: wishlistUrl,
        context: metadata.ownerName ? `from ${getPossessive(metadata.ownerName as string)} wishlist` : undefined,
      };
    case NotificationType.ITEM_COMMENT: {
      const wishlistOwnerName = metadata.wishlistOwnerName as string | undefined;
      return {
        actor: { name: actorName },
        action: 'chatted about',
        subject: (metadata.itemName as string) || 'an item',
        subjectLink: wishlistUrl,
        context: wishlistOwnerName ? `on ${getPossessive(wishlistOwnerName)} wishlist` : undefined,
      };
    }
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
        subjectLink: metadata.groupId ? `/groups/${metadata.groupId}/settings` : undefined,
      };
    case NotificationType.EVENT_STARTING:
      return {
        actor: { name: 'Reminder' },
        action: 'Event starting soon:',
        subject: (metadata.eventName as string) || 'an event',
        subjectLink: eventUrl,
      };
    case NotificationType.DIB_REVEALED:
      return {
        actor: { name: actorName },
        action: 'saw that you dibbed',
        subject: (metadata.itemName as string) || 'an item',
        subjectLink: wishlistUrl,
      };
    case NotificationType.ITEM_PRICE_CHANGED:
      return {
        actor: { name: 'System' },
        action: 'Price changed for',
        subject: (metadata.itemName as string) || 'an item',
        subjectLink: wishlistUrl,
      };
    default:
      // For default/system notifications, use a stacked layout:
      // - actor.name = "System" (shown small at top)
      // - subject = notification.title (shown bold in middle)
      // - action = notification.message (shown normal at bottom)
      return {
        actor: { name: 'System' },
        action: notification.message,
        subject: notification.title,
        subjectLink: actionUrl,
      };
  }
};

export const Navigation = React.memo(function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // Track when all notifications have been visually marked as read (hides dot immediately)
  const [allVisuallyRead, setAllVisuallyRead] = useState(false);
  const { zoom, increaseZoom, decreaseZoom, canIncrease, canDecrease } = useZoom();
  const isPageVisible = usePageVisibility();
  const { isPeekProofActive, togglePeekProof } = usePeekProofMode();

  // Fetch all navigation data in a single aggregated query (reduces 4 API calls to 1)
  const { data: navigationData } = trpc.user.getNavigationData.useQuery(
    undefined,
    // Only poll when page is visible to reduce unnecessary API calls
    { refetchInterval: isPageVisible ? 30000 : false }
  );

  // Fetch drafts count for dynamic Wishlists dropdown
  const { data: drafts } = trpc.item.getDrafts.useQuery();
  const draftCount = drafts?.length ?? 0;

  // Extract data from aggregated response
  const notificationsData = navigationData?.notifications;
  const pendingInvites = navigationData?.pendingGroupInvites;
  const pendingInvitesCount = pendingInvites?.length ?? 0;
  const activeDibsCount = navigationData?.activeDibsCount ?? 0;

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
        subjectLink: parsed.subjectLink,
        context: parsed.context,
        contextLink: parsed.contextLink,
        timestamp: formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true }),
        priority: notification.priority as 'LOW' | 'MEDIUM' | 'HIGH',
        isRead: notification.isRead,
      };
    });
  }, [notificationsData]);

  const unreadCount = navigationData?.unreadCount ?? 0;
  // Total badge count includes both unread notifications and pending invites
  const totalBadgeCount = unreadCount + pendingInvitesCount;
  // Show badge unless all have been visually marked as read
  const showNotificationBadge = !allVisuallyRead && totalBadgeCount > 0;

  // Reset allVisuallyRead when new notifications come in or unread count changes
  React.useEffect(() => {
    if (totalBadgeCount > 0) {
      setAllVisuallyRead(false);
    }
  }, [totalBadgeCount]);

  // Get consistent avatar URL using the same utility as account page
  const avatarUrl = user.id ? getAvatarUrl({ ...user, id: user.id }) : user.image || '';

  // Build nav items with dynamic Wishlists dropdown based on draft count
  const navItems = useMemo(() => {
    const wishlistDropdown: Array<{
      href: string;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number;
      className?: string;
    }> = [
      { href: '/wishlists', label: 'My Wishlists', icon: WishlistIcon },
      { href: '/wishlists/shared', label: 'Shared Wishlists', icon: Users },
      { href: '/wishlists/followed', label: 'Followed', icon: Heart },
    ];

    // Add Drafts option when there are drafts
    if (draftCount > 0) {
      wishlistDropdown.push({
        href: '/wishlists/drafts',
        label: 'Drafts',
        icon: FileEdit,
        badge: draftCount,
        className: 'text-warning',
      });
    }

    return [
      { href: '/dashboard', label: 'Dashboard', icon: DashboardIcon },
      { href: '/groups', label: 'Groups', icon: GroupIcon, alsoMatchPaths: ['/events'] },
      {
        href: '/wishlists',
        label: 'Wishlists',
        icon: WishlistIcon,
        alsoMatchPaths: ['/wishlists/shared', '/wishlists/followed', '/wishlists/drafts'],
        dropdown: wishlistDropdown,
      },
    ];
  }, [draftCount]);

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
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-20 items-center justify-between">
          <div className="flex items-center gap-2 md:gap-6 lg:gap-12">
            {/* Mobile Menu Button */}
            <button
              className="btn btn-ghost btn-circle text-primary-content md:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <MenuIcon className="h-5 w-5" />
            </button>

            {/* Mobile Drawer */}
            <div
              className={cn(
                'fixed inset-0 z-50 md:hidden',
                mobileMenuOpen ? 'visible' : 'invisible'
              )}
            >
              {/* Overlay */}
              <div
                className={cn(
                  'absolute inset-0 bg-black/50 transition-opacity duration-300',
                  mobileMenuOpen ? 'opacity-100' : 'opacity-0'
                )}
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              />
              {/* Drawer panel */}
              <div
                className={cn(
                  'absolute left-0 top-0 h-full w-[85vw] max-w-sm bg-base-100 shadow-xl transition-transform duration-300 ease-out flex flex-col',
                  mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                )}
              >
                {/* Drawer header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-base-200 bg-base-100">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <Avatar
                      src={avatarUrl}
                      alt={user.name || 'Profile'}
                      fallback={user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?'}
                      size="lg"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-lg text-base-content truncate">
                        {user.name || 'User'}
                      </p>
                      <p className="text-sm text-base-content/60 truncate">
                        {user.email}
                      </p>
                    </div>
                    <Link
                      href="/account"
                      className="btn btn-ghost btn-circle"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Profile settings"
                    >
                      <Settings className="h-5 w-5 text-base-content/70" />
                    </Link>
                  </div>
                  <button
                    className="btn btn-ghost btn-circle"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>

                {/* Navigation menu - full width touch targets */}
                <nav className="flex-1 overflow-y-auto">
                  <div className="py-2">
                    {navItems.map((item) => {
                      const IconComponent = item.icon;
                      const isActive = isNavItemActive(item);

                      // Handle items with dropdown - show sub-items on mobile
                      if (item.dropdown) {
                        return (
                          <div key={item.href}>
                            {item.dropdown.map((dropdownItem, index) => {
                              const DropdownIcon = dropdownItem.icon;
                              const isDropdownActive = pathname === dropdownItem.href;
                              return (
                                <Link
                                  key={dropdownItem.href}
                                  href={dropdownItem.href}
                                  className={cn(
                                    'flex items-center gap-3 px-5 py-3.5 text-sm font-medium transition-colors active:bg-base-200',
                                    isDropdownActive
                                      ? 'text-primary bg-primary/10 border-l-4 border-primary'
                                      : 'text-base-content hover:bg-base-200',
                                    !isDropdownActive && dropdownItem.className
                                  )}
                                  onClick={() => setMobileMenuOpen(false)}
                                >
                                  <DropdownIcon className={cn('h-5 w-5', isDropdownActive ? 'text-primary' : dropdownItem.className || 'text-base-content/70')} />
                                  <span className="flex-1">{dropdownItem.label}</span>
                                  {dropdownItem.badge && (
                                    <span className="badge badge-warning badge-sm">{dropdownItem.badge}</span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        );
                      }

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            'flex items-center gap-3 px-5 py-3.5 text-sm font-medium transition-colors active:bg-base-200',
                            isActive
                              ? 'text-primary bg-primary/10 border-l-4 border-primary'
                              : 'text-base-content hover:bg-base-200'
                          )}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <IconComponent className={cn('h-5 w-5', isActive ? 'text-primary' : 'text-base-content/70')} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>

                </nav>

                {/* Footer actions - always visible */}
                <div className="border-t border-base-200 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] bg-base-100 space-y-2">
                  {/* Peek-Proof Mode toggle */}
                  <button
                    onClick={togglePeekProof}
                    className={cn(
                      'flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-sm font-medium transition-colors',
                      isPeekProofActive
                        ? 'text-info bg-info/10 active:bg-info/20'
                        : 'text-base-content bg-base-200 active:bg-base-300'
                    )}
                  >
                    {isPeekProofActive ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                    Peek-Proof Mode
                    {isPeekProofActive && (
                      <span className="badge badge-info badge-xs">On</span>
                    )}
                  </button>
                  {/* Sign out */}
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      signOut({ callbackUrl: '/auth/signin' });
                    }}
                    className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg text-sm font-medium text-error bg-error/10 active:bg-error/20 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </div>

            {/* Logo - centered on mobile */}
            <LogoWithCursor lightText />

            {/* Desktop Navigation */}
            <div className="hidden gap-8 md:flex md:items-center">
              {navItems.map((item) => {
                const IconComponent = item.icon;
                const isActive = isNavItemActive(item);

                // Handle items with dropdown
                if (item.dropdown) {
                  return (
                    <div key={item.href} className="dropdown dropdown-hover dropdown-bottom">
                      <Link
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
                        <ChevronDown className="h-3 w-3 text-base-content/60" />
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
                      <ul className="dropdown-content menu bg-base-200 rounded-box z-50 w-52 p-2 shadow-lg border border-base-300 before:absolute before:-top-4 before:left-0 before:right-0 before:h-4 before:content-['']" style={{ marginTop: '1rem' }}>
                        {item.dropdown.map((dropdownItem) => {
                          const DropdownIcon = dropdownItem.icon;
                          const isDropdownItemActive = pathname === dropdownItem.href;
                          return (
                            <li key={dropdownItem.href}>
                              <Link
                                href={dropdownItem.href}
                                className={cn(
                                  'flex items-center gap-2',
                                  isDropdownItemActive && 'menu-active',
                                  !isDropdownItemActive && dropdownItem.className
                                )}
                              >
                                <DropdownIcon className={cn('h-4 w-4', !isDropdownItemActive && dropdownItem.className)} />
                                <span className="flex-1">{dropdownItem.label}</span>
                                {dropdownItem.badge && (
                                  <span className="badge badge-warning badge-sm">{dropdownItem.badge}</span>
                                )}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                }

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
                  className="relative transition-colors text-primary-content hover:bg-primary-content/10 hover:border-primary-content/20 rounded-full"
                  aria-label={`My Dibs${activeDibsCount > 0 ? ` - ${activeDibsCount} items` : ''}`}
                >
                  <ShoppingCart className="h-5 w-5" />
                  {activeDibsCount > 0 && (
                    <span className="my-dibs-badge absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-error text-[10px] font-bold text-error-content">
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
                <ActionIcon
                  variant="ghost"
                  size="lg"
                  className={cn('relative transition-colors text-primary-content hover:bg-primary-content/10 hover:border-primary-content/20 rounded-full')}
                  aria-label="Notifications"
                  aria-haspopup="true"
                  aria-expanded={notificationsOpen}
                >
                  <Bell className="h-5 w-5" />
                  {/* Notification badge - show when there are unread notifications or pending invites (unless all visually read) */}
                  {showNotificationBadge && (
                    <span className="bg-error absolute top-1 right-1 h-2 w-2 animate-pulse rounded-full" />
                  )}
                </ActionIcon>
              </Popover.Target>
              <Popover.Dropdown className="p-0 w-80 bg-base-200 border border-base-300 rounded-xl shadow-xl overflow-hidden">
                <div className="px-4 py-3 bg-base-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-base-content">Notifications</h3>
                    {showNotificationBadge && (
                      <span className="badge badge-primary badge-sm">{totalBadgeCount} new</span>
                    )}
                  </div>
                </div>
                {/* Pending Group Invites Section */}
                {pendingInvitesCount > 0 && (
                  <div className="border-b border-base-300">
                    <div className="px-4 py-2 bg-primary/10">
                      <span className="text-xs font-bold uppercase tracking-wide text-primary">
                        Pending Invites ({pendingInvitesCount})
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto">
                      {pendingInvites?.slice(0, 3).map((invite) => (
                        <Link
                          key={invite.id}
                          href="/groups"
                          className="flex items-center gap-3 px-4 py-2 hover:bg-base-300 transition-colors"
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
                <div className="max-h-[min(50vh,320px)] overflow-y-auto">
                  <NotificationActivityFeed
                    activities={notifications}
                    onNavigate={() => setNotificationsOpen(false)}
                    onAllVisibleRead={() => setAllVisuallyRead(true)}
                    totalUnreadCount={unreadCount}
                    isMenuOpen={notificationsOpen}
                  />
                </div>
                <div className="border-t border-base-300 p-2 bg-base-200">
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

            {/* Profile dropdown - Desktop only */}
            <div className="hidden md:block dropdown dropdown-end dropdown-hover dropdown-bottom">
              <div
                tabIndex={0}
                role="button"
                className="cursor-pointer transition-all hover:opacity-80 hover:bg-white/10 rounded-full p-1"
              >
                <Avatar
                  src={avatarUrl}
                  alt={user.name || 'Profile'}
                  fallback={user.name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?'}
                  size="sm"
                  className="ring-2 ring-base-content/20 dark:ring-white/50"
                />
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content menu bg-base-200 rounded-box z-50 w-52 p-2 shadow-lg border border-base-300 before:absolute before:-top-4 before:left-0 before:right-0 before:h-4 before:content-['']"
                style={{ marginTop: '0.5rem' }}
              >
                <li>
                  <Link href="/account" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    My Account
                  </Link>
                </li>
                <li className="menu-divider" />
                <li>
                  <button
                    onClick={togglePeekProof}
                    className={cn(
                      'flex items-center gap-2',
                      isPeekProofActive && 'text-info'
                    )}
                  >
                    {isPeekProofActive ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                    Peek-Proof Mode
                    {isPeekProofActive && (
                      <span className="badge badge-info badge-xs ml-auto">On</span>
                    )}
                  </button>
                </li>
                <li className="menu-divider" />
                <li>
                  <button
                    onClick={() => signOut({ callbackUrl: '/auth/signin' })}
                    className="flex items-center gap-2 text-error"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
});
