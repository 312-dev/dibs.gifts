'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Button } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';

type FollowButtonProps = {
  wishlistId: string;
  initialIsFollowing: boolean;
  /** If provided, called when unauthenticated user clicks button. If not provided, button works normally. */
  onAuthRequired?: () => void;
};

export function FollowButton({ wishlistId, initialIsFollowing, onAuthRequired }: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);

  const followMutation = trpc.wishlistFollower.follow.useMutation();
  const unfollowMutation = trpc.wishlistFollower.unfollow.useMutation();

  const isPending = followMutation.isPending || unfollowMutation.isPending;

  const handleToggleFollow = async () => {
    // If auth is required (guest user), trigger auth modal instead
    if (onAuthRequired) {
      onAuthRequired();
      return;
    }

    if (isPending) return;

    try {
      if (isFollowing) {
        await unfollowMutation.mutateAsync({ wishlistId });
        setIsFollowing(false);
        notifications.success('Unfollowed wishlist');
      } else {
        await followMutation.mutateAsync({ wishlistId });
        setIsFollowing(true);
        notifications.success('Following wishlist');
      }
    } catch {
      notifications.error(isFollowing ? 'Failed to unfollow' : 'Failed to follow');
    }
  };

  return (
    <Button
      variant={isFollowing ? 'outline' : 'default'}
      size="sm"
      onClick={handleToggleFollow}
      disabled={isPending}
      className={`gap-1.5 ${
        isFollowing
          ? 'border-primary text-primary hover:bg-primary/10'
          : ''
      }`}
    >
      <Heart
        className={`h-4 w-4 ${isFollowing ? 'fill-primary text-primary' : ''}`}
      />
      {isFollowing ? 'Following' : 'Follow'}
    </Button>
  );
}
