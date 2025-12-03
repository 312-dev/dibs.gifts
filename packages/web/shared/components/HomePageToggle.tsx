'use client';

import { Home } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { useState } from 'react';

type HomePageType = 'dashboard' | 'wishlists' | 'groups' | 'group';

interface HomePageToggleProps {
  pageType: HomePageType;
  groupId?: string; // Required when pageType is 'group'
  className?: string;
}

/**
 * Legacy checkbox-based HomePageToggle
 * @deprecated Use HomePageIconToggle instead for the new icon-based design
 */
export function HomePageToggle({ pageType, groupId, className = '' }: HomePageToggleProps) {
  const utils = trpc.useUtils();
  const { data: currentPreference, isLoading } = trpc.user.getHomePagePreference.useQuery();

  const updatePreference = trpc.user.updateHomePagePreference.useMutation({
    onSuccess: () => {
      utils.user.getHomePagePreference.invalidate();
      notifications.success('Home page updated');
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to update home page');
    },
  });

  const isCurrentHomePage = (() => {
    if (!currentPreference) return false;
    if (pageType === 'group') {
      return currentPreference.type === 'group' && currentPreference.groupId === groupId;
    }
    return currentPreference.type === pageType;
  })();

  const handleToggle = () => {
    if (isCurrentHomePage) {
      // Reset to dashboard
      updatePreference.mutate({ type: 'dashboard' });
    } else {
      // Set this page as home
      updatePreference.mutate({
        type: pageType,
        groupId: pageType === 'group' ? groupId : undefined
      });
    }
  };

  if (isLoading) {
    return null;
  }

  return (
    <label className={`hidden sm:flex items-center gap-2 cursor-pointer text-sm ${className}`}>
      <input
        type="checkbox"
        className="checkbox checkbox-sm checkbox-primary"
        checked={isCurrentHomePage}
        onChange={handleToggle}
        disabled={updatePreference.isPending}
      />
      <Home className="h-4 w-4 text-base-content/60" />
      <span className="text-base-content/80">Make this my home page</span>
    </label>
  );
}

interface HomePageIconToggleProps {
  pageType: HomePageType;
  groupId?: string;
  /** The default icon to show when not hovering (and not set as home page) */
  defaultIcon: LucideIcon;
  /** Size classes for the icon */
  iconClassName?: string;
}

/**
 * Icon-based home page toggle that shows on hover
 * - Shows default icon normally
 * - On hover: shows house icon with tooltip "Make this my home page"
 * - When set as home: shows solid house icon permanently
 * - When hovering while set as home: shows "Unset home page" tooltip
 */
export function HomePageIconToggle({
  pageType,
  groupId,
  defaultIcon: DefaultIcon,
  iconClassName = 'h-5 w-5 sm:h-6 sm:w-6',
}: HomePageIconToggleProps) {
  const [isHovering, setIsHovering] = useState(false);
  const utils = trpc.useUtils();
  const { data: currentPreference, isLoading } = trpc.user.getHomePagePreference.useQuery();

  const updatePreference = trpc.user.updateHomePagePreference.useMutation({
    onSuccess: (_, variables) => {
      utils.user.getHomePagePreference.invalidate();
      if (variables.type === 'dashboard' && pageType !== 'dashboard') {
        notifications.success('Home page unset');
      } else {
        notifications.success('Home page set!');
      }
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to update home page');
    },
  });

  const isCurrentHomePage = (() => {
    if (!currentPreference) return false;
    if (pageType === 'group') {
      return currentPreference.type === 'group' && currentPreference.groupId === groupId;
    }
    return currentPreference.type === pageType;
  })();

  const handleClick = () => {
    if (updatePreference.isPending) return;
    // Don't allow unsetting dashboard since it's the default
    if (isCurrentHomePage && pageType === 'dashboard') return;

    if (isCurrentHomePage) {
      // Reset to dashboard
      updatePreference.mutate({ type: 'dashboard' });
    } else {
      // Set this page as home
      updatePreference.mutate({
        type: pageType,
        groupId: pageType === 'group' ? groupId : undefined
      });
    }
  };

  if (isLoading) {
    return (
      <div className="hidden sm:flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-primary/10 shrink-0">
        <DefaultIcon className={`${iconClassName} text-primary`} />
      </div>
    );
  }

  // Determine which icon to show
  // For dashboard: always show the default icon (Sparkles), never switch to house
  // For other pages: show house icon on hover or when set as home
  const showHouseIcon = pageType === 'dashboard'
    ? false  // Dashboard always shows its default icon (Sparkles)
    : (isCurrentHomePage || isHovering);
  const tooltipText = isCurrentHomePage
    ? (pageType === 'dashboard' ? 'This is your home page' : 'Unset home page')
    : 'Make this my home page';

  // Dashboard when set as home: not interactive (just shows the home icon)
  const isNonInteractive = isCurrentHomePage && pageType === 'dashboard';

  return (
    <div
      className="tooltip tooltip-bottom hidden sm:flex"
      data-tip={tooltipText}
    >
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        disabled={updatePreference.isPending || isNonInteractive}
        className={`
          flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-xl shrink-0
          transition-all duration-200
          ${isNonInteractive
            ? 'bg-primary/20 cursor-default'
            : showHouseIcon
              ? 'bg-primary/20 hover:bg-primary/30 cursor-pointer'
              : 'bg-primary/10 hover:bg-primary/20 cursor-pointer'
          }
          ${updatePreference.isPending ? 'opacity-50 cursor-wait' : ''}
        `}
        aria-label={tooltipText}
      >
        {showHouseIcon ? (
          <Home
            className={`${iconClassName} text-primary ${isCurrentHomePage ? '' : 'animate-pulse'}`}
            fill={isCurrentHomePage ? 'currentColor' : 'none'}
          />
        ) : (
          <DefaultIcon className={`${iconClassName} text-primary`} />
        )}
      </button>
    </div>
  );
}

interface MobileIconProps {
  icon: LucideIcon;
  iconClassName?: string;
}

/**
 * Non-interactive icon for mobile (no home page toggle functionality)
 */
export function MobilePageIcon({ icon: Icon, iconClassName = 'h-5 w-5 sm:h-6 sm:w-6' }: MobileIconProps) {
  return (
    <div className="flex sm:hidden items-center justify-center h-10 w-10 rounded-xl bg-primary/10 shrink-0">
      <Icon className={`${iconClassName} text-primary`} />
    </div>
  );
}

interface InlineHomePageToggleProps {
  pageType: HomePageType;
  groupId?: string;
  /** Optional default icon to show when not hovering (defaults to Home icon) */
  defaultIcon?: LucideIcon;
}

/**
 * Inline home page toggle that shows an icon
 * Used for pages with custom headers (like group detail page)
 * - Shows default icon normally (or outline house icon if no default)
 * - On hover: shows house icon with tooltip "Make this my home page"
 * - When set as home: shows solid house icon permanently
 * - On hover when set: tooltip "Unset home page"
 */
export function InlineHomePageToggle({
  pageType,
  groupId,
  defaultIcon: DefaultIcon,
}: InlineHomePageToggleProps) {
  const [isHovering, setIsHovering] = useState(false);
  const utils = trpc.useUtils();
  const { data: currentPreference, isLoading } = trpc.user.getHomePagePreference.useQuery();

  const updatePreference = trpc.user.updateHomePagePreference.useMutation({
    onSuccess: (_, variables) => {
      utils.user.getHomePagePreference.invalidate();
      if (variables.type === 'dashboard' && pageType !== 'dashboard') {
        notifications.success('Home page unset');
      } else {
        notifications.success('Home page set!');
      }
    },
    onError: (error) => {
      notifications.error(error.message || 'Failed to update home page');
    },
  });

  const isCurrentHomePage = (() => {
    if (!currentPreference) return false;
    if (pageType === 'group') {
      return currentPreference.type === 'group' && currentPreference.groupId === groupId;
    }
    return currentPreference.type === pageType;
  })();

  const handleClick = () => {
    if (updatePreference.isPending) return;

    if (isCurrentHomePage) {
      updatePreference.mutate({ type: 'dashboard' });
    } else {
      updatePreference.mutate({
        type: pageType,
        groupId: pageType === 'group' ? groupId : undefined
      });
    }
  };

  if (isLoading) {
    return null;
  }

  const tooltipText = isCurrentHomePage ? 'Unset home page' : 'Make this my home page';

  // Show house icon when hovering or when set as home page
  // Otherwise show the default icon (if provided) or the house icon
  const showHouseIcon = isCurrentHomePage || isHovering;

  return (
    <div
      className="tooltip tooltip-bottom hidden sm:inline-flex"
      data-tip={tooltipText}
    >
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        disabled={updatePreference.isPending}
        className={`
          inline-flex items-center justify-center p-2 rounded-lg
          transition-all duration-200 cursor-pointer
          ${isCurrentHomePage || isHovering
            ? 'bg-primary/20 hover:bg-primary/30'
            : 'bg-base-200/50 hover:bg-primary/10'
          }
          ${updatePreference.isPending ? 'opacity-50 cursor-wait' : ''}
        `}
        aria-label={tooltipText}
      >
        {showHouseIcon ? (
          <Home
            className={`h-5 w-5 text-primary ${isHovering && !isCurrentHomePage ? 'animate-pulse' : ''}`}
            fill={isCurrentHomePage ? 'currentColor' : 'none'}
          />
        ) : DefaultIcon ? (
          <DefaultIcon className="h-5 w-5 text-base-content/60" />
        ) : (
          <Home className="h-5 w-5 text-base-content/60" />
        )}
      </button>
    </div>
  );
}
