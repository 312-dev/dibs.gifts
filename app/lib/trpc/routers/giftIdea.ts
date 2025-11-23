import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { GiftIdea } from '../../../entities/gift-idea/GiftIdea.entity';
import { Wishlist } from '../../../entities/wishlist/Wishlist.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { User } from '../../../entities/user/User.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { TRPCError } from '@trpc/server';
import { getEffectiveUserDisplay } from '../../utils/identity';

export const giftIdeaRouter = router({
  /**
   * List gift ideas for a wishlist.
   * The wishlist owner will NOT see any gift ideas (they are hidden from them).
   * Other users see their own ideas + ideas marked as visibleToGroup.
   */
  listByWishlist: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Wishlist owner should NEVER see gift ideas
      if (wishlist.owner.id === user.id) {
        return [];
      }

      // Get all gift ideas for this wishlist
      const allIdeas = await ctx.em.find(
        GiftIdea,
        { wishlist: { id: input.wishlistId } },
        {
          populate: ['addedByUser', 'dibs', 'dibs.user', 'dibs.group'],
          orderBy: { createdAt: 'DESC' },
        }
      );

      // Filter: show user's own ideas + ideas marked as visible to group
      const filteredIdeas = allIdeas.filter(
        (idea) => idea.addedByUser.id === user.id || idea.visibleToGroup
      );

      // Add effective display names for idea creators and dibbers
      const groupId = wishlist.event?.group?.id;
      const ideasWithDisplay = await Promise.all(
        filteredIdeas.map(async (idea) => {
          // Get effective display for addedByUser
          let addedByUserDisplay;
          if (groupId) {
            const membership = await ctx.em.findOne(GroupMembership, {
              user: idea.addedByUser,
              group: { id: groupId },
            });
            addedByUserDisplay = getEffectiveUserDisplay(idea.addedByUser, membership);
          }

          // Get effective display for each dibber
          const dibsWithDisplay = await Promise.all(
            idea.dibs.getItems().map(async (dib) => {
              let dibberDisplay;
              if (groupId) {
                const membership = await ctx.em.findOne(GroupMembership, {
                  user: dib.user,
                  group: { id: groupId },
                });
                dibberDisplay = getEffectiveUserDisplay(dib.user, membership);
              }

              return {
                id: dib.id,
                userId: dib.user.id,
                userDisplayName: dibberDisplay?.effectiveDisplayName || dib.user.displayName,
                userAvatarUrl: dibberDisplay?.effectiveAvatarUrl || dib.user.customAvatarUrl || dib.user.generatedAvatarUrl,
                type: dib.type,
                quantity: dib.quantity,
                purchased: dib.purchased,
                purchasedAt: dib.purchasedAt,
                groupDibId: dib.groupDibId,
                isAnonymousToOutsiders: dib.isAnonymousToOutsiders,
                createdAt: dib.createdAt,
              };
            })
          );

          return {
            id: idea.id,
            name: idea.name,
            notes: idea.notes,
            url: idea.url,
            price: idea.price != null ? Number(idea.price) : null,
            quantity: idea.quantity,
            thumbnailUrl: idea.thumbnailUrl,
            visibleToGroup: idea.visibleToGroup,
            allowGroupDibs: idea.allowGroupDibs,
            createdAt: idea.createdAt,
            updatedAt: idea.updatedAt,
            addedByUserId: idea.addedByUser.id,
            addedByUserDisplayName: addedByUserDisplay?.effectiveDisplayName || idea.addedByUser.displayName,
            addedByUserAvatarUrl: addedByUserDisplay?.effectiveAvatarUrl || idea.addedByUser.customAvatarUrl || idea.addedByUser.generatedAvatarUrl,
            isOwnIdea: idea.addedByUser.id === user.id,
            dibs: dibsWithDisplay,
          };
        })
      );

      return ideasWithDisplay;
    }),

  /**
   * Create a new gift idea suggestion for someone else's wishlist
   */
  create: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        name: z.string().min(1),
        notes: z.string().optional(),
        url: z.string().optional(),
        price: z.number().optional(),
        quantity: z.number().int().min(1).optional(),
        thumbnailUrl: z.string().optional(),
        visibleToGroup: z.boolean().optional(),
        allowGroupDibs: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Can't add gift ideas to your own wishlist
      if (wishlist.owner.id === user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You cannot add gift suggestions to your own wishlist',
        });
      }

      // Check if wishlist allows off-list ideas
      if (wishlist.settings.allowOfflistIdeas === false) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'This wishlist does not accept gift suggestions',
        });
      }

      const giftIdea = new GiftIdea(wishlist, user, input.name);
      if (input.notes) giftIdea.notes = input.notes;
      if (input.url) giftIdea.url = input.url;
      if (input.price) giftIdea.price = input.price;
      if (input.quantity) giftIdea.quantity = input.quantity;
      if (input.thumbnailUrl) giftIdea.thumbnailUrl = input.thumbnailUrl;
      if (input.visibleToGroup !== undefined) giftIdea.visibleToGroup = input.visibleToGroup;
      if (input.allowGroupDibs !== undefined) giftIdea.allowGroupDibs = input.allowGroupDibs;

      await ctx.em.persistAndFlush(giftIdea);

      return {
        id: giftIdea.id,
        name: giftIdea.name,
        visibleToGroup: giftIdea.visibleToGroup,
      };
    }),

  /**
   * Update a gift idea (only the creator can update)
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        notes: z.string().optional().nullable(),
        url: z.string().optional().nullable(),
        price: z.number().optional().nullable(),
        quantity: z.number().int().min(1).optional(),
        thumbnailUrl: z.string().optional().nullable(),
        visibleToGroup: z.boolean().optional(),
        allowGroupDibs: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const giftIdea = await ctx.em.findOne(
        GiftIdea,
        { id: input.id },
        { populate: ['addedByUser'] }
      );
      if (!giftIdea) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only the creator can update
      if (giftIdea.addedByUser.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the creator can edit this gift idea',
        });
      }

      if (input.name !== undefined) giftIdea.name = input.name;
      if (input.notes !== undefined) giftIdea.notes = input.notes || undefined;
      if (input.url !== undefined) giftIdea.url = input.url || undefined;
      if (input.price !== undefined) giftIdea.price = input.price || undefined;
      if (input.quantity !== undefined) giftIdea.quantity = input.quantity;
      if (input.thumbnailUrl !== undefined) giftIdea.thumbnailUrl = input.thumbnailUrl || undefined;
      if (input.visibleToGroup !== undefined) giftIdea.visibleToGroup = input.visibleToGroup;
      if (input.allowGroupDibs !== undefined) giftIdea.allowGroupDibs = input.allowGroupDibs;

      await ctx.em.flush();
      return giftIdea;
    }),

  /**
   * Check if a gift idea can be safely deleted (returns warning info if dibs exist)
   */
  checkDelete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const giftIdea = await ctx.em.findOne(
        GiftIdea,
        { id: input.id },
        { populate: ['addedByUser'] }
      );
      if (!giftIdea) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only the creator can delete
      if (giftIdea.addedByUser.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the creator can delete this gift idea',
        });
      }

      // Check if gift idea has any dibs
      const dibs = await ctx.em.find(Dib, { giftIdea }, { populate: ['user'] });

      if (dibs.length > 0) {
        const dibberNames = dibs.map((d) => d.user.displayName);
        return {
          canDelete: false,
          requiresConfirmation: true,
          dibberNames,
          message: `This gift idea has been claimed by ${dibberNames.join(', ')}. Please contact them before deleting.`,
        };
      }

      return {
        canDelete: true,
        requiresConfirmation: false,
        dibberNames: [],
        message: null,
      };
    }),

  /**
   * Delete a gift idea (only the creator can delete)
   */
  delete: protectedProcedure
    .input(z.object({ id: z.string(), confirmedContact: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const giftIdea = await ctx.em.findOne(
        GiftIdea,
        { id: input.id },
        { populate: ['addedByUser'] }
      );
      if (!giftIdea) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only the creator can delete
      if (giftIdea.addedByUser.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the creator can delete this gift idea',
        });
      }

      // Check if gift idea has any dibs - require confirmation if so
      const dibs = await ctx.em.find(Dib, { giftIdea }, { populate: ['user'] });

      if (dibs.length > 0 && !input.confirmedContact) {
        const dibberNames = dibs.map((d) => d.user.displayName);
        throw new TRPCError({
          code: 'PRECONDITION_FAILED',
          message: `This gift idea has been claimed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
        });
      }

      await ctx.em.removeAndFlush(giftIdea);
      return { success: true };
    }),
});
