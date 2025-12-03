'use client';

import { useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { ThumbsUp, Heart, PartyPopper, MessageCircleQuestion, LucideIcon } from 'lucide-react';

// Available reactions constant
export const AVAILABLE_REACTIONS = [
  { emoji: 'thumbs-up', icon: ThumbsUp, label: 'Like' },
  { emoji: 'heart', icon: Heart, label: 'Love' },
  { emoji: 'party', icon: PartyPopper, label: 'Celebrate' },
  { emoji: 'question', icon: MessageCircleQuestion, label: 'Question' },
] as const;

export type AvailableReaction = (typeof AVAILABLE_REACTIONS)[number];

export interface ReactionSummary {
  summary: Record<string, number>; // emoji -> count
  userReaction: { emoji: string; id: string } | null;
  total: number;
}

export interface UseItemReactionsOptions {
  itemIds: string[];
  groupId: string | undefined;
  enabled?: boolean;
}

export interface UseItemReactionsReturn {
  reactionSummaries: Record<string, ReactionSummary> | undefined;
  toggleReaction: (itemId: string, emoji: string) => Promise<void>;
  removeReaction: (reactionId: string) => Promise<void>;
  isToggling: boolean;
  isRemoving: boolean;
  availableReactions: typeof AVAILABLE_REACTIONS;
  getReactionIcon: (emoji: string) => LucideIcon;
  refetchReactions: () => void;
}

export function useItemReactions({
  itemIds,
  groupId,
  enabled = true,
}: UseItemReactionsOptions): UseItemReactionsReturn {
  const utils = trpc.useUtils();

  // Query reaction summaries for all items (only when groupId is present)
  const { data: reactionSummaries, refetch: refetchReactions } =
    trpc.reaction.getSummariesForItems.useQuery(
      {
        itemIds,
        groupId: groupId || '',
      },
      {
        enabled: enabled && !!groupId && itemIds.length > 0,
      }
    );

  // Toggle reaction mutation
  const toggleReactionMutation = trpc.reaction.toggle.useMutation({
    onSuccess: () => utils.reaction.getSummariesForItems.invalidate(),
  });

  // Remove reaction mutation
  const removeReactionMutation = trpc.reaction.remove.useMutation({
    onSuccess: () => utils.reaction.getSummariesForItems.invalidate(),
  });

  // Handle toggling a reaction
  const toggleReaction = useCallback(
    async (itemId: string, emoji: string) => {
      if (!groupId) return;

      await toggleReactionMutation.mutateAsync({
        itemId,
        groupId,
        emoji,
      });
    },
    [groupId, toggleReactionMutation]
  );

  // Handle removing a specific reaction by ID
  const removeReaction = useCallback(
    async (reactionId: string) => {
      await removeReactionMutation.mutateAsync({ id: reactionId });
    },
    [removeReactionMutation]
  );

  // Get the icon component for an emoji string
  const getReactionIcon = useCallback((emojiStr: string): LucideIcon => {
    const reaction = AVAILABLE_REACTIONS.find((r) => r.emoji === emojiStr);
    return reaction ? reaction.icon : ThumbsUp;
  }, []);

  return {
    reactionSummaries,
    toggleReaction,
    removeReaction,
    isToggling: toggleReactionMutation.isPending,
    isRemoving: removeReactionMutation.isPending,
    availableReactions: AVAILABLE_REACTIONS,
    getReactionIcon,
    refetchReactions,
  };
}
