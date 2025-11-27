import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { PinnedPage } from '../../../entities/pinned-page/PinnedPage.entity';
import { User } from '../../../entities/user/User.entity';
import { TRPCError } from '@trpc/server';

const MAX_PINNED_PAGES = 10;

export const pinRouter = router({
  // List all pinned pages for the current user
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const pins = await ctx.em.find(
      PinnedPage,
      { user: { id: user.id } },
      { orderBy: { sortOrder: 'ASC', createdAt: 'ASC' } }
    );

    return pins.map((pin) => ({
      id: pin.id,
      path: pin.path,
      title: pin.title,
      sortOrder: pin.sortOrder,
      createdAt: pin.createdAt,
    }));
  }),

  // Pin a page
  pin: protectedProcedure
    .input(
      z.object({
        path: z.string().min(1).max(500),
        title: z.string().min(1).max(255),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if already pinned
      const existing = await ctx.em.findOne(PinnedPage, {
        user: { id: user.id },
        path: input.path,
      });

      if (existing) {
        // Already pinned, just return it
        return {
          id: existing.id,
          path: existing.path,
          title: existing.title,
          sortOrder: existing.sortOrder,
        };
      }

      // Check max limit
      const count = await ctx.em.count(PinnedPage, { user: { id: user.id } });
      if (count >= MAX_PINNED_PAGES) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Maximum of ${MAX_PINNED_PAGES} pinned pages reached`,
        });
      }

      // Get the next sort order
      const maxSort = await ctx.em.findOne(
        PinnedPage,
        { user: { id: user.id } },
        { orderBy: { sortOrder: 'DESC' } }
      );
      const nextSortOrder = (maxSort?.sortOrder ?? -1) + 1;

      const pin = new PinnedPage(user, input.path, input.title);
      pin.sortOrder = nextSortOrder;
      await ctx.em.persistAndFlush(pin);

      return {
        id: pin.id,
        path: pin.path,
        title: pin.title,
        sortOrder: pin.sortOrder,
      };
    }),

  // Unpin a page
  unpin: protectedProcedure
    .input(z.object({ path: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const pin = await ctx.em.findOne(PinnedPage, {
        user: { id: user.id },
        path: input.path,
      });

      if (pin) {
        await ctx.em.removeAndFlush(pin);
      }

      return { success: true };
    }),

  // Reorder pinned pages
  reorder: protectedProcedure
    .input(
      z.object({
        fromIndex: z.number().min(0),
        toIndex: z.number().min(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Get all pins in order
      const pins = await ctx.em.find(
        PinnedPage,
        { user: { id: user.id } },
        { orderBy: { sortOrder: 'ASC', createdAt: 'ASC' } }
      );

      if (
        input.fromIndex >= pins.length ||
        input.toIndex >= pins.length
      ) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid index' });
      }

      // Perform the reorder
      const [moved] = pins.splice(input.fromIndex, 1);
      pins.splice(input.toIndex, 0, moved);

      // Update sort orders
      for (let i = 0; i < pins.length; i++) {
        pins[i].sortOrder = i;
      }

      await ctx.em.flush();

      return pins.map((pin) => ({
        id: pin.id,
        path: pin.path,
        title: pin.title,
        sortOrder: pin.sortOrder,
      }));
    }),

  // Check if a path is pinned
  isPinned: protectedProcedure
    .input(z.object({ path: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) return false;

      const pin = await ctx.em.findOne(PinnedPage, {
        user: { id: user.id },
        path: input.path,
      });

      return !!pin;
    }),
});
