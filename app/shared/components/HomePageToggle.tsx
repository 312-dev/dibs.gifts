'use client';

import { Home } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';

type HomePageType = 'dashboard' | 'wishlists' | 'groups' | 'group';

interface HomePageToggleProps {
  pageType: HomePageType;
  groupId?: string; // Required when pageType is 'group'
  className?: string;
}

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
