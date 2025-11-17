import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Comment } from '../../../entities/comment/Comment.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { TRPCError } from '@trpc/server';
import { getEffectiveUserDisplay } from '../../utils/identity';

export const commentRouter = router({
  listByItem: protectedProcedure
    .input(z.object({ itemId: z.string(), groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      const comments = await ctx.em.find(
        Comment,
        {
          item: { id: input.itemId },
          group: { id: input.groupId },
        },
        { populate: ['user', 'item', 'group'], orderBy: { createdAt: 'ASC' } }
      );

      // Add effective display names for comment authors (per-group identity protection)
      const commentsWithDisplay = await Promise.all(
        comments.map(async (comment) => {
          // Get membership for per-group display
          const membership = await ctx.em.findOne(GroupMembership, {
            user: comment.user,
            group: comment.group,
          });

          const userDisplay = getEffectiveUserDisplay(comment.user, membership);

          return {
            ...comment,
            userEffectiveDisplayName: userDisplay.effectiveDisplayName,
            userEffectiveAvatarUrl: userDisplay.effectiveAvatarUrl,
          };
        })
      );

      return commentsWithDisplay;
    }),

  create: protectedProcedure
    .input(
      z.object({
        itemId: z.string(),
        groupId: z.string(),
        content: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      const comment = new Comment(item, user, group, input.content);
      await ctx.em.persistAndFlush(comment);
      return comment;
    }),
});
