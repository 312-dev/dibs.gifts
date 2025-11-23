import { z } from 'zod';
import { randomUUID } from 'crypto';
import { router, protectedProcedure, publicProcedure } from '../init';
import {
  Wishlist,
  WishlistType,
  WishlistVisibility,
  WishlistStatus,
} from '../../../entities/wishlist/Wishlist.entity';
import { User } from '../../../entities/user/User.entity';
import { Item } from '../../../entities/item/Item.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { TRPCError } from '@trpc/server';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { decryptAddress } from '../../utils/encryption';

export const wishlistRouter = router({
  getById: publicProcedure
    .input(z.object({ id: z.string(), includeGroupMembers: z.boolean().optional(), shareToken: z.string().optional() }))
    .query(async ({ ctx, input }) => {
    const wishlist = await ctx.em.findOne(
      Wishlist,
      { id: input.id },
      { populate: ['owner', 'event', 'event.group'] }
    );
    if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

    // Check visibility
    const viewer = ctx.user?.email ? await ctx.em.findOne(User, { email: ctx.user.email }) : null;
    const isOwner = viewer?.id === wishlist.owner.id;

    // Helper to check if viewer is in any of owner's groups
    const isInOwnerGroups = async (): Promise<boolean> => {
      if (!viewer) return false;
      const ownerMemberships = await ctx.em.find(GroupMembership, { user: wishlist.owner });
      const ownerGroupIds = ownerMemberships.map(m => m.group.id);
      if (ownerGroupIds.length === 0) return false;
      const viewerMembership = await ctx.em.findOne(GroupMembership, {
        user: viewer,
        group: { id: { $in: ownerGroupIds } },
      });
      return !!viewerMembership;
    };

    // Owner can always view their own wishlist
    if (!isOwner) {
      if (wishlist.visibility === WishlistVisibility.PRIVATE) {
        // For event wishlists, allow all group members to view
        if (wishlist.type === WishlistType.EVENT && wishlist.event?.group && viewer) {
          const membership = await ctx.em.findOne(GroupMembership, {
            user: viewer,
            group: wishlist.event.group,
          });
          if (!membership) {
            throw new TRPCError({ code: 'FORBIDDEN' });
          }
        } else {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      } else if (wishlist.visibility === WishlistVisibility.ALL_MY_GROUPS) {
        // Allow if viewer shares any group with the owner
        if (!(await isInOwnerGroups())) {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      } else if (wishlist.visibility === WishlistVisibility.GROUPS_AND_LINK) {
        // Allow if viewer is in owner's groups OR has valid share token
        const hasValidToken = input.shareToken && wishlist.shareToken && input.shareToken === wishlist.shareToken;
        const inGroups = await isInOwnerGroups();
        if (!hasValidToken && !inGroups) {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      }
      // PUBLIC visibility allows anyone to view - no check needed
    }

    // Get effective display name and avatar for owner (group-specific if event wishlist)
    let ownerMembership: GroupMembership | null = null;
    if (wishlist.event?.group) {
      ownerMembership = await ctx.em.findOne(GroupMembership, {
        user: wishlist.owner,
        group: wishlist.event.group,
      });
    }

    const ownerDisplay = getEffectiveUserDisplay(wishlist.owner, ownerMembership);

    // Get the most recent item activity (created or updated)
    const mostRecentItem = await ctx.em.findOne(
      Item,
      { wishlist: { id: wishlist.id } },
      { orderBy: { updatedAt: 'DESC' } }
    );

    // Determine lastItemActivity: use most recent of item's createdAt/updatedAt
    let lastItemActivity: Date | null = null;
    if (mostRecentItem) {
      lastItemActivity = mostRecentItem.updatedAt > mostRecentItem.createdAt
        ? mostRecentItem.updatedAt
        : mostRecentItem.createdAt;
    }

    // Check if any item has shipDirectlyToOwner enabled
    const hasDirectShipItems = await ctx.em.count(Item, {
      wishlist: { id: wishlist.id },
      shipDirectlyToOwner: true,
    }) > 0;

    // SECURITY: Shipping address should only be shown to:
    // 1. The owner themselves
    // 2. Authenticated users who have claimed (dibbed) an item with shipDirectlyToOwner
    // NOT to anonymous visitors even if showShippingAddress is enabled
    let ownerShippingAddress = null;
    const isPersonalList = !wishlist.event;
    const showShippingAddressSetting = isPersonalList && wishlist.settings.showShippingAddress === true;

    if (isOwner) {
      // Owner can always see their own address
      ownerShippingAddress = decryptAddress(wishlist.owner.shippingAddress);
    } else if (viewer && showShippingAddressSetting) {
      // For authenticated users, check if they have a dib on an item that requires shipping
      const viewerDibsOnDirectShipItems = await ctx.em.count(Dib, {
        user: viewer,
        item: {
          wishlist: { id: wishlist.id },
          shipDirectlyToOwner: true,
        },
      });

      if (viewerDibsOnDirectShipItems > 0) {
        ownerShippingAddress = decryptAddress(wishlist.owner.shippingAddress);
      }
    }

    // Optionally fetch group members for avatar stack (similar to event.getById pattern)
    let members: Array<{
      id: string;
      displayName: string | null;
      email: string;
      avatarUrl: string | null;
      perGroupDisplayName: string | null;
      perGroupAvatarUrl: string | null;
    }> | null = null;

    if (input.includeGroupMembers && wishlist.event?.group) {
      const memberships = await ctx.em.find(
        GroupMembership,
        { group: wishlist.event.group },
        { populate: ['user'] }
      );

      members = memberships.map((m) => ({
        id: m.user.id,
        displayName: m.user.displayName ?? null,
        email: m.user.email,
        avatarUrl: m.user.customAvatarUrl || m.user.generatedAvatarUrl || null,
        perGroupDisplayName: m.perGroupDisplayName ?? null,
        perGroupAvatarUrl: m.perGroupAvatarUrl ?? null,
      }));
    }

    return {
      ...wishlist,
      ownerEffectiveDisplayName: ownerDisplay.effectiveDisplayName,
      ownerEffectiveAvatarUrl: ownerDisplay.effectiveAvatarUrl,
      ownerGiftPreferences: wishlist.owner.giftPreferences ?? null,
      ownerShippingAddress,
      ownerBirthDate: wishlist.owner.birthDate ?? null,
      ownerShowAge: wishlist.owner.showAge ?? false,
      isOwner,
      lastItemActivity,
      hasDirectShipItems,
      members,
    };
  }),

  listByUser: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const userId = input.userId || user.id;
      const wishlists = await ctx.em.find(
        Wishlist,
        { owner: { id: userId } },
        { populate: ['owner', 'event', 'event.group'] }
      );

      // Get item counts and effective display for each wishlist
      const wishlistsWithCounts = await Promise.all(
        wishlists.map(async (wishlist) => {
          const itemCount = await ctx.em.count(Item, { wishlist: { id: wishlist.id } });

          // Get effective display name and avatar for owner
          let ownerMembership: GroupMembership | null = null;
          if (wishlist.event?.group) {
            ownerMembership = await ctx.em.findOne(GroupMembership, {
              user: wishlist.owner,
              group: wishlist.event.group,
            });
          }

          const ownerDisplay = getEffectiveUserDisplay(wishlist.owner, ownerMembership);

          return {
            ...wishlist,
            itemCount,
            ownerEffectiveDisplayName: ownerDisplay.effectiveDisplayName,
            ownerEffectiveAvatarUrl: ownerDisplay.effectiveAvatarUrl,
          };
        })
      );

      return wishlistsWithCounts;
    }),

  listByEvent: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { id: input.eventId } },
        { populate: ['owner', 'event', 'event.group'] }
      );

      // Add effective display and stats for each wishlist owner
      const wishlistsWithStats = await Promise.all(
        wishlists.map(async (wishlist) => {
          // Get membership for per-group display name/avatar
          let ownerMembership: GroupMembership | null = null;
          if (wishlist.event?.group) {
            ownerMembership = await ctx.em.findOne(GroupMembership, {
              user: wishlist.owner,
              group: wishlist.event.group,
            });
          }

          const ownerDisplay = getEffectiveUserDisplay(wishlist.owner, ownerMembership);

          // Get item counts
          const totalItems = await ctx.em.count(Item, { wishlist: { id: wishlist.id } });
          const claimedItems = await ctx.em.count(Dib, {
            item: { wishlist: { id: wishlist.id } }
          });

          return {
            ...wishlist,
            ownerEffectiveDisplayName: ownerDisplay.effectiveDisplayName,
            ownerEffectiveAvatarUrl: ownerDisplay.effectiveAvatarUrl,
            totalItems,
            claimedItems,
            remainingItems: totalItems - claimedItems,
          };
        })
      );

      return wishlistsWithStats;
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        type: z.enum(['BIRTHDAY', 'CUSTOM', 'EVENT']),
        eventId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = new Wishlist(user, input.type as WishlistType, input.name);

      await ctx.em.persistAndFlush(wishlist);
      return wishlist;
    }),

  updateSettings: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        description: z.string().optional().nullable(),
        settings: z.object({
          allowOfflistIdeas: z.boolean().optional(),
          allowGroupDibs: z.boolean().optional(),
          showShippingAddress: z.boolean().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only owner can update wishlist settings
      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can update wishlist settings' });
      }

      // showShippingAddress only applies to personal (non-event) lists
      if (input.settings.showShippingAddress !== undefined && wishlist.event) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'showShippingAddress setting is only available for personal lists, not event/group lists',
        });
      }

      // Update description if provided
      if (input.description !== undefined) {
        wishlist.description = input.description || undefined;
      }

      // Merge settings
      wishlist.settings = {
        ...wishlist.settings,
        ...input.settings,
      };

      await ctx.em.persistAndFlush(wishlist);
      return wishlist;
    }),

  updateVisibility: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        visibility: z.enum(['PRIVATE', 'PUBLIC', 'ALL_MY_GROUPS', 'GROUPS_AND_LINK']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only owner can update visibility
      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can update wishlist visibility' });
      }

      // Visibility settings only apply to personal (non-event) lists
      if (wishlist.event) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Visibility settings are only available for personal lists. Event lists are always visible to group members.',
        });
      }

      wishlist.visibility = input.visibility as WishlistVisibility;

      // Generate shareToken if switching to GROUPS_AND_LINK and no token exists
      if (input.visibility === 'GROUPS_AND_LINK' && !wishlist.shareToken) {
        wishlist.shareToken = randomUUID().replace(/-/g, '').substring(0, 16);
      }

      await ctx.em.persistAndFlush(wishlist);

      return { visibility: wishlist.visibility, shareToken: wishlist.shareToken };
    }),

  regenerateShareLink: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only owner can regenerate share link
      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can regenerate the share link' });
      }

      // Generate new share token
      wishlist.shareToken = randomUUID().replace(/-/g, '').substring(0, 16);
      await ctx.em.persistAndFlush(wishlist);

      return { shareToken: wishlist.shareToken };
    }),

  listByGroup: protectedProcedure
    .input(z.object({ groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Get all wishlists for events in this group
      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { group: { id: input.groupId } }, status: WishlistStatus.ACTIVE },
        { populate: ['owner', 'event', 'event.group'] }
      );

      // Get item counts and dib counts for each wishlist
      const wishlistsWithStats = await Promise.all(
        wishlists.map(async (wishlist) => {
          const itemCount = await ctx.em.count(Item, { wishlist: { id: wishlist.id } });
          const claimedCount = await ctx.em.count(Dib, {
            item: { wishlist: { id: wishlist.id } }
          });

          // Get effective display name and avatar for owner
          let ownerMembership: GroupMembership | null = null;
          if (wishlist.event?.group) {
            ownerMembership = await ctx.em.findOne(GroupMembership, {
              user: wishlist.owner,
              group: wishlist.event.group,
            });
          }

          const ownerDisplay = getEffectiveUserDisplay(wishlist.owner, ownerMembership);

          return {
            id: wishlist.id,
            name: wishlist.name,
            itemCount,
            claimedCount,
            owner: {
              id: wishlist.owner.id,
              displayName: ownerDisplay.effectiveDisplayName,
              avatarUrl: ownerDisplay.effectiveAvatarUrl,
            },
            event: wishlist.event ? {
              id: wishlist.event.id,
              name: wishlist.event.name,
            } : null,
          };
        })
      );

      return wishlistsWithStats;
    }),

  /**
   * Delete a wishlist permanently.
   *
   * Authorization:
   * - Wishlist owner can delete their own EVENT-type wishlists
   * - Group admin can delete any EVENT-type wishlist for events in their group
   *
   * Restrictions:
   * - Only EVENT-type wishlists can be deleted
   * - Cannot delete if there are active dibs from other users
   * - Cascade deletes all items, dibs, and comments
   */
  deleteWishlist: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Fetch wishlist with all necessary relationships
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Only EVENT-type wishlists can be deleted
      if (wishlist.type !== WishlistType.EVENT) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Only event wishlists can be deleted. Use archive for other wishlist types.',
        });
      }

      // Check if wishlist is associated with an event
      if (!wishlist.event) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Wishlist is not associated with an event',
        });
      }

      // Authorization check
      const isOwner = wishlist.owner.id === user.id;
      let isGroupAdmin = false;

      if (!isOwner && wishlist.event.group) {
        // Check if user is admin of the group that owns the event
        const membership = await ctx.em.findOne(GroupMembership, {
          user,
          group: wishlist.event.group,
        });

        isGroupAdmin = membership?.role === GroupRole.ADMIN;
      }

      if (!isOwner && !isGroupAdmin) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have permission to delete this wishlist',
        });
      }

      // Get all items in the wishlist
      const items = await ctx.em.find(Item, { wishlist });

      // Check for active dibs from other users
      if (!isGroupAdmin) {
        // Owner can only delete if no one else has dibbed items
        for (const item of items) {
          const dibs = await ctx.em.find(Dib, { item });
          const hasOtherUserDibs = dibs.some((dib) => dib.user.id !== user.id);

          if (hasOtherUserDibs) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Cannot delete wishlist with active dibs from other users',
            });
          }
        }
      }

      // Cascade delete: Delete all related entities
      // 1. Delete all comments on items
      for (const item of items) {
        const comments = await ctx.em.find(Comment, { item });
        ctx.em.remove(comments);
      }

      // 2. Delete all dibs on items
      for (const item of items) {
        const dibs = await ctx.em.find(Dib, { item });
        ctx.em.remove(dibs);
      }

      // 3. Delete all items
      ctx.em.remove(items);

      // 4. Delete the wishlist
      ctx.em.remove(wishlist);

      // Persist all deletions
      await ctx.em.flush();

      return { success: true };
    }),
});
