import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Reaction } from '../../../entities/reaction/Reaction.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Group } from '../../../entities/group/Group.entity';
import { TRPCError } from '@trpc/server';

export const reactionRouter = router({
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

  add: protectedProcedure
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

      const reaction = new Reaction(item, user, group, input.emoji);
      await ctx.em.persistAndFlush(reaction);
      return reaction;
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
