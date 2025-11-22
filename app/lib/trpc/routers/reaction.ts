import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Reaction } from '../../../entities/reaction/Reaction.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Group } from '../../../entities/group/Group.entity';
import { TRPCError } from '@trpc/server';

export const reactionRouter = router({
  // Get reaction summaries for multiple items (counts per emoji type + user's single reaction)
  getSummariesForItems: protectedProcedure
    .input(z.object({ itemIds: z.array(z.string()), groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      const result: Record<string, {
        summary: Record<string, number>; // emoji -> count
        userReaction: { emoji: string; id: string } | null; // user's single reaction (emoji + id for removal)
        total: number;
      }> = {};

      // Initialize all items with empty data
      for (const itemId of input.itemIds) {
        result[itemId] = { summary: {}, userReaction: null, total: 0 };
      }

      // Fetch all reactions for these items in this group
      const reactions = await ctx.em.find(
        Reaction,
        {
          item: { id: { $in: input.itemIds } },
          group: { id: input.groupId },
        },
        { populate: ['user', 'item'] }
      );

      // Get current user
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });

      // Group reactions by item
      for (const reaction of reactions) {
        const itemId = reaction.item.id;
        if (!result[itemId]) {
          result[itemId] = { summary: {}, userReaction: null, total: 0 };
        }

        // Count by emoji
        if (!result[itemId].summary[reaction.emoji]) {
          result[itemId].summary[reaction.emoji] = 0;
        }
        result[itemId].summary[reaction.emoji]++;
        result[itemId].total++;

        // Track user's single reaction (only one allowed per item)
        if (currentUser && reaction.user.id === currentUser.id) {
          result[itemId].userReaction = { emoji: reaction.emoji, id: reaction.id };
        }
      }

      return result;
    }),

  listByItem: protectedProcedure
    .input(z.object({ itemId: z.string(), groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      const reactions = await ctx.em.find(
        Reaction,
        {
          item: { id: input.itemId },
          group: { id: input.groupId },
        },
        { populate: ['user', 'item', 'group'] }
      );
      return reactions;
    }),

  // Toggle reaction: add new, remove if same emoji, replace if different emoji
  toggle: protectedProcedure
    .input(
      z.object({
        itemId: z.string(),
        groupId: z.string(),
        emoji: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user already has a reaction on this item in this group
      const existingReaction = await ctx.em.findOne(Reaction, {
        item: { id: input.itemId },
        user: { id: user.id },
        group: { id: input.groupId },
      });

      if (existingReaction) {
        if (existingReaction.emoji === input.emoji) {
          // Same emoji - toggle off (remove)
          await ctx.em.removeAndFlush(existingReaction);
          return { action: 'removed' as const, emoji: input.emoji };
        } else {
          // Different emoji - replace
          existingReaction.emoji = input.emoji;
          await ctx.em.flush();
          return { action: 'replaced' as const, emoji: input.emoji, reaction: existingReaction };
        }
      } else {
        // No existing reaction - add new
        const reaction = new Reaction(item, user, group, input.emoji);
        await ctx.em.persistAndFlush(reaction);
        return { action: 'added' as const, emoji: input.emoji, reaction };
      }
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const reaction = await ctx.em.findOne(Reaction, { id: input.id });
      if (!reaction) throw new TRPCError({ code: 'NOT_FOUND' });

      await ctx.em.removeAndFlush(reaction);
      return { success: true };
    }),
});
