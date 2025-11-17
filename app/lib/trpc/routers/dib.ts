import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib } from '../../../entities/dib/Dib.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { TRPCError } from '@trpc/server';

export const dibRouter = router({
  callDibs: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if already dibbed
      const existingDib = await ctx.em.findOne(Dib, { item });
      if (existingDib) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item already claimed' });
      }

      const dib = new Dib(item, user);
      await ctx.em.persistAndFlush(dib);
      return dib;
    }),

  undoDibs: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const dib = await ctx.em.findOne(Dib, {
        item: { id: input.itemId },
        user,
      });

      if (!dib) throw new TRPCError({ code: 'NOT_FOUND' });

      await ctx.em.removeAndFlush(dib);
      return { success: true };
    }),
});
