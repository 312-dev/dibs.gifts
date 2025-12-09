import { z } from 'zod';
import { randomUUID } from 'crypto';
import { router, protectedProcedure, publicProcedure } from '../init';
import {
  Wishlist,
  WishlistType,
  WishlistVisibility,
  WishlistStatus,
  ConfettiStyle,
} from '../../../entities/wishlist/Wishlist.entity';
import { User } from '../../../entities/user/User.entity';
import { Item, ItemType } from '../../../entities/item/Item.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { Event } from '../../../entities/event/Event.entity';
import { WishlistCollaborator } from '../../../entities/wishlist/WishlistCollaborator.entity';
import { WishlistLink } from '../../../entities/wishlist/WishlistLink.entity';
import { WishlistFollower } from '../../../entities/wishlist/WishlistFollower.entity';
import { TRPCError } from '@trpc/server';
import { decryptAddress } from '../../utils/encryption';
import { getAvatarUrl } from '../../utils/avatar';
import { addEffectiveDisplayFields, buildCollaboratorDisplay, buildMemberDisplayFromMembership } from '../../services/user-display.service';
import { canManageWishlistItems } from './wishlistCollaborator';
import { getActiveSupportSessionForGroup } from '../middleware/admin';
import { SupportPermission } from '@/shared/types/support-permission';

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

    // Pre-fetch all memberships needed for permission checks and display in a single query
    // This consolidates 3-4 separate queries into one batch query
    let ownerMemberships: GroupMembership[] = [];
    let viewerMembershipInEventGroup: GroupMembership | null = null;
    let ownerMembership: GroupMembership | null = null;
    let viewerSharesGroup = false;

    if (viewer || wishlist.event?.group) {
      const eventGroupId = wishlist.event?.group?.id;
      const needOwnerMemberships = !isOwner && (
        wishlist.visibility === WishlistVisibility.ALL_MY_GROUPS ||
        wishlist.visibility === WishlistVisibility.MUTUAL_GROUP_MEMBERS ||
        wishlist.visibility === WishlistVisibility.GROUPS_AND_LINK // deprecated
      );

      // Batch fetch memberships: owner's memberships + viewer's event group membership (fixes multiple queries)
      const membershipPromises: Promise<unknown>[] = [];

      // Promise 0: Owner memberships (if needed for visibility check)
      if (needOwnerMemberships) {
        membershipPromises.push(
          ctx.em.find(GroupMembership, { user: wishlist.owner }, { populate: ['group'] })
        );
      } else {
        membershipPromises.push(Promise.resolve([]));
      }

      // Promise 1: Owner's membership in event group (for display name)
      if (eventGroupId) {
        membershipPromises.push(
          ctx.em.findOne(GroupMembership, { user: wishlist.owner, group: { id: eventGroupId } })
        );
      } else {
        membershipPromises.push(Promise.resolve(null));
      }

      // Promise 2: Viewer's membership in event group
      if (viewer && eventGroupId) {
        membershipPromises.push(
          ctx.em.findOne(GroupMembership, { user: viewer, group: { id: eventGroupId } })
        );
      } else {
        membershipPromises.push(Promise.resolve(null));
      }

      const [ownerMembershipsResult, ownerMembershipResult, viewerEventMembershipResult] = await Promise.all(membershipPromises);

      ownerMemberships = ownerMembershipsResult as GroupMembership[];
      ownerMembership = ownerMembershipResult as GroupMembership | null;
      viewerMembershipInEventGroup = viewerEventMembershipResult as GroupMembership | null;

      // Check if viewer shares any group with owner (for ALL_MY_GROUPS and GROUPS_AND_LINK)
      // This query depends on ownerMemberships result, so it must run after Promise.all
      if (viewer && ownerMemberships.length > 0) {
        const ownerGroupIds = ownerMemberships.map(m => m.group.id);
        const viewerInSharedGroup = await ctx.em.findOne(GroupMembership, {
          user: viewer,
          group: { id: { $in: ownerGroupIds } },
        });
        viewerSharesGroup = !!viewerInSharedGroup;
      }
    }

    // Check for support session with VIEW_WISHLISTS permission for this group
    const wishlistGroupId = wishlist.event?.group?.id;
    const supportSession = wishlistGroupId
      ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
      : null;
    const hasValidSupportSession = supportSession?.permissions.includes(SupportPermission.VIEW_WISHLISTS) ||
      supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS);

    // Owner can always view their own wishlist
    if (!isOwner) {
      // Allow if user has a valid support session for this group
      if (hasValidSupportSession) {
        // Support session grants access - skip other visibility checks
      } else if (wishlist.visibility === WishlistVisibility.PRIVATE) {
        // For event wishlists, allow all group members to view
        if (wishlist.type === WishlistType.EVENT && wishlist.event?.group && viewer) {
          if (!viewerMembershipInEventGroup) {
            throw new TRPCError({ code: 'FORBIDDEN' });
          }
        } else {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      } else if (wishlist.visibility === WishlistVisibility.ALL_MY_GROUPS) {
        // Allow if viewer shares any group with the owner
        if (!viewerSharesGroup) {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      } else if (wishlist.visibility === WishlistVisibility.MUTUAL_GROUP_MEMBERS) {
        // Allow only if viewer shares a group with the owner (no link-based access)
        if (!viewerSharesGroup) {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      } else if (wishlist.visibility === WishlistVisibility.GROUPS_AND_LINK) {
        // DEPRECATED: Treat the same as MUTUAL_GROUP_MEMBERS (no link-based access)
        // Kept for backwards compatibility with existing data
        if (!viewerSharesGroup) {
          throw new TRPCError({ code: 'FORBIDDEN' });
        }
      }
      // PUBLIC visibility allows anyone to view - no check needed
    }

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

    // Determine if viewer is in a mutual group with owner
    const viewerIsInMutualGroup = viewerSharesGroup || !!viewerMembershipInEventGroup;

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

      members = memberships.map(buildMemberDisplayFromMembership);
    }

    // Check if viewer is a collaborator
    let isCollaborator = false;
    let collaborators: Array<{
      id: string;
      displayName: string | null;
      avatarUrl: string | null;
      addedAt: Date;
    }> = [];

    if (viewer) {
      // Check if viewer is a collaborator
      const viewerCollaborship = await ctx.em.findOne(WishlistCollaborator, {
        wishlist,
        user: viewer,
      });
      isCollaborator = !!viewerCollaborship;
    }

    // Get all collaborators for the wishlist (visible to owner and collaborators)
    if (isOwner || isCollaborator) {
      const wishlistCollaborators = await ctx.em.find(
        WishlistCollaborator,
        { wishlist },
        { populate: ['user'] }
      );

      collaborators = wishlistCollaborators.map((c) => buildCollaboratorDisplay(c.user, c.addedAt));
    }

    // SECURITY: Shipping address should only be shown to:
    // 1. The owner themselves
    // 2. Users who share a group with the owner AND there are "ship to me" items
    // 3. Collaborators on the wishlist AND there are "ship to me" items
    // NOT to public/anonymous visitors or users who only have link access
    let ownerShippingAddress = null;
    const canSeeShippingAddress = viewerIsInMutualGroup || isCollaborator;

    if (isOwner) {
      // Owner can always see their own address
      ownerShippingAddress = decryptAddress(wishlist.owner.shippingAddress);
    } else if (viewer && hasDirectShipItems && canSeeShippingAddress) {
      // Show address to users who share a group with owner OR are collaborators
      ownerShippingAddress = decryptAddress(wishlist.owner.shippingAddress);
    }

    // Check if viewer can manage items
    const canManageItems = viewer ? await canManageWishlistItems(ctx.em, wishlist.id, viewer.id) : false;

    // Get followers count and check if viewer is following (active follows only)
    const followersCount = await ctx.em.count(WishlistFollower, { wishlist: { id: wishlist.id }, unfollowedAt: null });
    let isFollowing = false;
    if (viewer && !isOwner) {
      const viewerFollow = await ctx.em.findOne(WishlistFollower, { wishlist, user: viewer, unfollowedAt: null });
      isFollowing = !!viewerFollow;
    }

    return {
      ...wishlist,
      ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
      ownerGiftPreferences: wishlist.owner.giftPreferences ?? null,
      ownerShippingAddress,
      ownerBirthDate: wishlist.owner.birthDate ?? null,
      ownerShowAge: wishlist.owner.showAge ?? false,
      isOwner,
      isCollaborator,
      canManageItems,
      collaborators,
      itemsVersion: wishlist.itemsVersion,
      lastItemActivity,
      hasDirectShipItems,
      members,
      followersCount,
      isFollowing,
    };
  }),

  listByUser: protectedProcedure
    .input(z.object({ userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Security: Only allow users to list their own wishlists
      // If userId is provided and doesn't match current user, deny access
      if (input.userId && input.userId !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only view your own wishlists',
        });
      }

      const userId = user.id;
      const wishlists = await ctx.em.find(
        Wishlist,
        { owner: { id: userId } },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (wishlists.length === 0) {
        return [];
      }

      // Batch query 1: Get item counts for all wishlists at once (excluding drafts)
      const wishlistIds = wishlists.map((w) => w.id);
      const allItems = await ctx.em.find(Item, {
        wishlist: { id: { $in: wishlistIds } },
        isDraft: false,
      });
      const itemCountByWishlist = new Map<string, number>();
      for (const item of allItems) {
        const count = itemCountByWishlist.get(item.wishlist.id) || 0;
        itemCountByWishlist.set(item.wishlist.id, count + 1);
      }

      // Batch query 2: Get memberships for all relevant groups at once
      const groupIds = [...new Set(wishlists.map((w) => w.event?.group?.id).filter(Boolean))] as string[];
      const ownerIds = [...new Set(wishlists.map((w) => w.owner.id))];
      let membershipMap = new Map<string, GroupMembership>();
      if (groupIds.length > 0) {
        const memberships = await ctx.em.find(GroupMembership, {
          user: { id: { $in: ownerIds } },
          group: { id: { $in: groupIds } },
        });
        // Key: `userId-groupId` for quick lookup
        for (const m of memberships) {
          membershipMap.set(`${m.user.id}-${m.group.id}`, m);
        }
      }

      // Build results using pre-computed maps
      const wishlistsWithCounts = wishlists.map((wishlist) => {
        const itemCount = itemCountByWishlist.get(wishlist.id) || 0;

        // Get effective display name and avatar for owner
        let ownerMembership: GroupMembership | null = null;
        if (wishlist.event?.group) {
          ownerMembership = membershipMap.get(`${wishlist.owner.id}-${wishlist.event.group.id}`) ?? null;
        }

        return {
          ...wishlist,
          itemCount,
          ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
        };
      });

      return wishlistsWithCounts;
    }),

  listByEvent: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Get current user to check ownership (for hiding dib counts on own wishlists)
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      const currentUserId = currentUser?.id;

      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { id: input.eventId }, status: WishlistStatus.ACTIVE },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (wishlists.length === 0) {
        return [];
      }

      const wishlistIds = wishlists.map((w) => w.id);
      const groupId = wishlists[0]?.event?.group?.id;

      // Batch query: Get all linked wishlists for these wishlists (symmetric - check both sides)
      const wishlistLinks = await ctx.em.find(WishlistLink, {
        $or: [
          { wishlistA: { id: { $in: wishlistIds } } },
          { wishlistB: { id: { $in: wishlistIds } } },
        ],
      });
      const linkedWishlistIdsByWishlist = new Map<string, string>();
      const linkedWishlistIds: string[] = [];
      for (const link of wishlistLinks) {
        // For each link, find which of our wishlists is in it and what the linked one is
        if (wishlistIds.includes(link.wishlistA.id)) {
          linkedWishlistIdsByWishlist.set(link.wishlistA.id, link.wishlistB.id);
          linkedWishlistIds.push(link.wishlistB.id);
        }
        if (wishlistIds.includes(link.wishlistB.id)) {
          linkedWishlistIdsByWishlist.set(link.wishlistB.id, link.wishlistA.id);
          linkedWishlistIds.push(link.wishlistA.id);
        }
      }

      // Combine all wishlist IDs (parent + linked) for item queries
      const allWishlistIdsForItems = [...wishlistIds, ...linkedWishlistIds];

      // Batch query 1: Get all items for these wishlists (including linked) at once (excluding drafts)
      const allItems = await ctx.em.find(Item, {
        wishlist: { id: { $in: allWishlistIdsForItems } },
        isDraft: false,
      });
      const itemCountByWishlist = new Map<string, number>();
      const itemIdsByWishlist = new Map<string, string[]>();
      const lastItemDateByWishlist = new Map<string, Date>();
      for (const item of allItems) {
        const wishlistId = item.wishlist.id;
        const count = itemCountByWishlist.get(wishlistId) || 0;
        itemCountByWishlist.set(wishlistId, count + 1);
        const ids = itemIdsByWishlist.get(wishlistId) || [];
        ids.push(item.id);
        itemIdsByWishlist.set(wishlistId, ids);
        // Track most recent item date (using createdAt for new item detection)
        const currentLastDate = lastItemDateByWishlist.get(wishlistId);
        if (!currentLastDate || item.createdAt > currentLastDate) {
          lastItemDateByWishlist.set(wishlistId, item.createdAt);
        }
      }

      // Batch query 2: Get all dibs for items in these wishlists at once
      const allItemIds = allItems.map((i) => i.id);
      const claimedCountByWishlist = new Map<string, number>();
      if (allItemIds.length > 0) {
        const allDibs = await ctx.em.find(Dib, {
          item: { id: { $in: allItemIds } },
        });
        // Map dibs back to wishlists
        const itemToWishlistMap = new Map<string, string>();
        for (const item of allItems) {
          itemToWishlistMap.set(item.id, item.wishlist.id);
        }
        // Count unique items with dibs per wishlist
        const claimedItemsByWishlist = new Map<string, Set<string>>();
        for (const dib of allDibs) {
          if (!dib.item) continue;
          const wishlistId = itemToWishlistMap.get(dib.item.id);
          if (wishlistId) {
            const claimedItems = claimedItemsByWishlist.get(wishlistId) || new Set();
            claimedItems.add(dib.item.id);
            claimedItemsByWishlist.set(wishlistId, claimedItems);
          }
        }
        for (const [wishlistId, claimedItems] of claimedItemsByWishlist) {
          claimedCountByWishlist.set(wishlistId, claimedItems.size);
        }
      }

      // Batch query 3: Get memberships for all owners in this group at once
      const ownerIds = [...new Set(wishlists.map((w) => w.owner.id))];
      let membershipMap = new Map<string, GroupMembership>();
      if (groupId && ownerIds.length > 0) {
        const memberships = await ctx.em.find(GroupMembership, {
          user: { id: { $in: ownerIds } },
          group: { id: groupId },
        });
        for (const m of memberships) {
          membershipMap.set(m.user.id, m);
        }
      }

      // Build results using pre-computed maps
      const wishlistsWithStats = wishlists.map((wishlist) => {
        const ownerMembership = membershipMap.get(wishlist.owner.id) ?? null;
        const isOwnWishlist = wishlist.owner.id === currentUserId;

        // Get counts from parent wishlist
        let totalItems = itemCountByWishlist.get(wishlist.id) || 0;
        let claimedItems = claimedCountByWishlist.get(wishlist.id) || 0;

        // Add counts from linked wishlist if one exists
        const linkedWishlistId = linkedWishlistIdsByWishlist.get(wishlist.id);
        if (linkedWishlistId) {
          totalItems += itemCountByWishlist.get(linkedWishlistId) || 0;
          claimedItems += claimedCountByWishlist.get(linkedWishlistId) || 0;
        }

        // PRIVACY: Don't reveal claimed counts to wishlist owners - this would tell them items have been dibbed
        if (isOwnWishlist) {
          claimedItems = 0;
        }

        return {
          ...wishlist,
          ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
          totalItems,
          claimedItems,
          remainingItems: totalItems - claimedItems,
          lastItemDate: lastItemDateByWishlist.get(wishlist.id) || null,
        };
      });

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
        confettiStyle: z.enum(['none', 'confetti-pink', 'confetti-blue', 'confetti-multi', 'snowfall', 'leaves']).optional().nullable(),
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

      // Prevent disabling offlist ideas if there are existing ideas
      if (input.settings.allowOfflistIdeas === false && wishlist.settings?.allowOfflistIdeas !== false) {
        const existingIdeas = await ctx.em.count(Item, {
          wishlist: wishlist,
          type: ItemType.GIFT_IDEA,
        });
        if (existingIdeas > 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Cannot disable offlist ideas while there are active contributions on your list from others.',
          });
        }
      }

      // Update description if provided
      if (input.description !== undefined) {
        wishlist.description = input.description || undefined;
      }

      // Update confetti style if provided (only for non-event wishlists)
      if (input.confettiStyle !== undefined && !wishlist.event) {
        wishlist.confettiStyle = input.confettiStyle as ConfettiStyle | undefined;
      }

      // Merge settings
      wishlist.settings = {
        ...wishlist.settings,
        ...input.settings,
      };

      await ctx.em.persistAndFlush(wishlist);
      return wishlist;
    }),

  /**
   * Update shipping address for a shared event wishlist.
   * Only admins/event creators can update.
   */
  updateShippingAddress: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        shippingAddress: z.object({
          name: z.string().optional(),
          street1: z.string().optional(),
          street2: z.string().optional(),
          city: z.string().optional(),
          state: z.string().optional(),
          postalCode: z.string().optional(),
          country: z.string().optional(),
          specialInstructions: z.string().optional(),
        }).nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group', 'event.createdBy'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only allow for EVENT type wishlists (shared event lists)
      if (wishlist.type !== WishlistType.EVENT) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Shipping address is only available for shared event lists' });
      }

      // Check if user is admin of the group or event creator
      const isEventCreator = wishlist.event?.createdBy?.id === user.id;
      const membership = wishlist.event?.group
        ? await ctx.em.findOne(GroupMembership, {
            user: { id: user.id },
            group: { id: wishlist.event.group.id },
          })
        : null;
      const isAdmin = membership?.role === 'ADMIN';

      if (!isEventCreator && !isAdmin) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only event creators and admins can update the shipping address' });
      }

      // Update shipping address (null to clear it)
      wishlist.shippingAddress = input.shippingAddress || undefined;

      await ctx.em.persistAndFlush(wishlist);
      return { success: true, shippingAddress: wishlist.shippingAddress };
    }),

  /**
   * Update gift preferences for a shared event wishlist.
   * Only admins/event creators can update.
   */
  updateGiftPreferences: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        giftPreferences: z.string().max(1000).nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group', 'event.createdBy'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only allow for EVENT type wishlists (shared event lists)
      if (wishlist.type !== WishlistType.EVENT) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Gift preferences are only available for shared event lists' });
      }

      // Check if user is admin of the group or event creator
      const isEventCreator = wishlist.event?.createdBy?.id === user.id;
      const membership = wishlist.event?.group
        ? await ctx.em.findOne(GroupMembership, {
            user: { id: user.id },
            group: { id: wishlist.event.group.id },
          })
        : null;
      const isAdmin = membership?.role === 'ADMIN';

      if (!isEventCreator && !isAdmin) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only event creators and admins can update gift preferences' });
      }

      // Update gift preferences (null to clear it)
      wishlist.giftPreferences = input.giftPreferences || undefined;

      await ctx.em.persistAndFlush(wishlist);
      return { success: true, giftPreferences: wishlist.giftPreferences };
    }),

  /**
   * Rename a wishlist.
   * Owner and collaborators can rename a wishlist.
   */
  rename: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        name: z.string().min(1).max(100),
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

      // Check if user can manage items (owner or collaborator)
      const canManage = await canManageWishlistItems(ctx.em, wishlist.id, user.id);
      if (!canManage) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have permission to rename this wishlist' });
      }

      wishlist.name = input.name;
      await ctx.em.persistAndFlush(wishlist);

      return { success: true, name: wishlist.name };
    }),

  updateVisibility: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        visibility: z.enum(['PRIVATE', 'MUTUAL_GROUP_MEMBERS', 'PUBLIC']),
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

      await ctx.em.persistAndFlush(wishlist);

      return { visibility: wishlist.visibility };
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
      // Get current user to check ownership (for hiding dib counts on own wishlists)
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      const currentUserId = currentUser?.id;

      // Get all wishlists for events in this group
      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { group: { id: input.groupId } }, status: WishlistStatus.ACTIVE },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (wishlists.length === 0) {
        return [];
      }

      const wishlistIds = wishlists.map(w => w.id);
      const ownerIds = [...new Set(wishlists.map(w => w.owner.id))];

      // Batch query 1: Get all items for these wishlists at once (excluding drafts)
      const allItems = await ctx.em.find(Item, {
        wishlist: { id: { $in: wishlistIds } },
        isDraft: false,
      });
      const itemCountByWishlist = new Map<string, number>();
      const itemIdsByWishlist = new Map<string, string[]>();
      for (const item of allItems) {
        const wishlistId = item.wishlist.id;
        itemCountByWishlist.set(wishlistId, (itemCountByWishlist.get(wishlistId) || 0) + 1);
        const ids = itemIdsByWishlist.get(wishlistId) || [];
        ids.push(item.id);
        itemIdsByWishlist.set(wishlistId, ids);
      }

      // Batch query 2: Get all dibs for these items at once
      const allItemIds = allItems.map(i => i.id);
      const claimedCountByWishlist = new Map<string, number>();
      if (allItemIds.length > 0) {
        const allDibs = await ctx.em.find(Dib, {
          item: { id: { $in: allItemIds } },
        });
        // Map dibs back to wishlists
        const itemToWishlistMap = new Map<string, string>();
        for (const item of allItems) {
          itemToWishlistMap.set(item.id, item.wishlist.id);
        }
        // Count unique items with dibs per wishlist
        const claimedItemsByWishlist = new Map<string, Set<string>>();
        for (const dib of allDibs) {
          if (!dib.item) continue;
          const wishlistId = itemToWishlistMap.get(dib.item.id);
          if (wishlistId) {
            const claimedItems = claimedItemsByWishlist.get(wishlistId) || new Set();
            claimedItems.add(dib.item.id);
            claimedItemsByWishlist.set(wishlistId, claimedItems);
          }
        }
        for (const [wishlistId, claimedItems] of claimedItemsByWishlist) {
          claimedCountByWishlist.set(wishlistId, claimedItems.size);
        }
      }

      // Batch query 3: Get all owner memberships for this group at once
      const memberships = await ctx.em.find(GroupMembership, {
        user: { id: { $in: ownerIds } },
        group: { id: input.groupId },
      });
      const membershipMap = new Map<string, GroupMembership>();
      for (const m of memberships) {
        membershipMap.set(m.user.id, m);
      }

      // Build results using pre-computed maps
      const wishlistsWithStats = wishlists.map((wishlist) => {
        const ownerMembership = membershipMap.get(wishlist.owner.id) ?? null;
        const effectiveDisplay = addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership);
        const isOwnWishlist = wishlist.owner.id === currentUserId;

        return {
          id: wishlist.id,
          name: wishlist.name,
          itemCount: itemCountByWishlist.get(wishlist.id) || 0,
          // PRIVACY: Don't reveal claimed counts to wishlist owners - this would tell them items have been dibbed
          claimedCount: isOwnWishlist ? 0 : (claimedCountByWishlist.get(wishlist.id) || 0),
          owner: {
            id: wishlist.owner.id,
            displayName: effectiveDisplay.ownerEffectiveDisplayName,
            avatarUrl: effectiveDisplay.ownerEffectiveAvatarUrl,
          },
          event: wishlist.event ? {
            id: wishlist.event.id,
            name: wishlist.event.name,
          } : null,
        };
      });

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

      if (items.length > 0) {
        const itemIds = items.map(i => i.id);

        // Batch query: Get all dibs for these items at once
        const allDibs = await ctx.em.find(Dib, {
          item: { id: { $in: itemIds } },
        }, { populate: ['user'] });

        // Check for active dibs from other users
        if (!isGroupAdmin) {
          const hasOtherUserDibs = allDibs.some((dib) => dib.user.id !== user.id);
          if (hasOtherUserDibs) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Cannot delete wishlist with active dibs from other users',
            });
          }
        }

        // Batch query: Get all comments for these items at once
        const allComments = await ctx.em.find(Comment, {
          item: { id: { $in: itemIds } },
        });

        // Cascade delete: Remove all related entities
        allComments.forEach(c => ctx.em.remove(c));
        allDibs.forEach(d => ctx.em.remove(d));
      }

      // Delete all items
      items.forEach(i => ctx.em.remove(i));

      // Delete the wishlist
      ctx.em.remove(wishlist);

      // Persist all deletions
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * Archive a wishlist
   * Also unlinks any linked lists when the archived list was a linked child
   */
  archive: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user || wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      // Birthday lists cannot be archived
      if (wishlist.type === WishlistType.BIRTHDAY) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Birthday wishlists cannot be archived',
        });
      }

      // Archive the wishlist
      wishlist.status = WishlistStatus.ARCHIVED;
      wishlist.archivedAt = new Date();

      // Auto-unlink: Remove any links involving this wishlist (symmetric - check both sides)
      const { WishlistLink } = await import('@/entities/wishlist/WishlistLink.entity');
      const links = await ctx.em.find(WishlistLink, {
        $or: [
          { wishlistA: { id: input.wishlistId } },
          { wishlistB: { id: input.wishlistId } },
        ],
      });

      for (const link of links) {
        ctx.em.remove(link);
      }

      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * Unarchive a wishlist
   */
  unarchive: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user || wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      // Unarchive the wishlist
      wishlist.status = WishlistStatus.ACTIVE;
      wishlist.archivedAt = undefined;

      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * Get empty upcoming wishlists for the current user.
   * Returns wishlists that:
   * 1. Have an event with startDate in the next 60 days
   * 2. Have no items
   * 3. Are owned by the current user
   * 4. Are active (not archived)
   *
   * Also checks for birthday wishlists if the user's birthday is within 60 days.
   */
  getEmptyUpcoming: protectedProcedure
    .query(async ({ ctx }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const now = new Date();
      const sixtyDaysFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

      // Find all active wishlists owned by this user
      const wishlists = await ctx.em.find(
        Wishlist,
        {
          owner: user,
          status: WishlistStatus.ACTIVE,
        },
        { populate: ['event'] }
      );

      if (wishlists.length === 0) {
        return [];
      }

      // Get item counts for all wishlists in a single batch query (excluding drafts)
      const wishlistIds = wishlists.map(w => w.id);
      const items = await ctx.em.find(Item, {
        wishlist: { id: { $in: wishlistIds } },
        isDraft: false,
      });
      const itemCountByWishlist = new Map<string, number>();
      for (const item of items) {
        const count = itemCountByWishlist.get(item.wishlist.id) || 0;
        itemCountByWishlist.set(item.wishlist.id, count + 1);
      }

      // Check if user's birthday is upcoming (within 60 days)
      const userBirthdayRaw = user.birthDate;
      let isBirthdayUpcoming = false;
      let nextBirthdayDate: Date | null = null;

      if (userBirthdayRaw) {
        // Ensure we have a Date object (may come as string from DB)
        const userBirthday = userBirthdayRaw instanceof Date ? userBirthdayRaw : new Date(userBirthdayRaw);

        // Extract month and day using UTC to avoid timezone shifts
        const birthMonth = userBirthday.getUTCMonth();
        const birthDay = userBirthday.getUTCDate();

        // Calculate this year's birthday in local time
        const thisYearBirthday = new Date(now.getFullYear(), birthMonth, birthDay);

        // If this year's birthday has passed, check next year's
        if (thisYearBirthday < now) {
          thisYearBirthday.setFullYear(now.getFullYear() + 1);
        }

        if (thisYearBirthday <= sixtyDaysFromNow) {
          isBirthdayUpcoming = true;
          nextBirthdayDate = thisYearBirthday;
        }
      }

      // Filter to empty wishlists with upcoming events or birthday wishlists
      const emptyUpcoming: Array<{
        id: string;
        name: string;
        type: WishlistType;
        eventDate: Date | null;
        eventName: string | null;
      }> = [];

      for (const wishlist of wishlists) {
        const itemCount = itemCountByWishlist.get(wishlist.id) || 0;

        // Skip wishlists that have items
        if (itemCount > 0) continue;

        // Check event-based wishlists
        // Skip if event is inactive or deleted
        if (wishlist.event && wishlist.event.isActive && !wishlist.event.deletedAt) {
          const eventDateRaw = wishlist.event.startDate;
          // Ensure we have a proper Date and normalize to local midnight for comparison
          const eventDate = eventDateRaw instanceof Date ? eventDateRaw : new Date(eventDateRaw);
          // Create a local date from UTC components to avoid timezone shift issues
          const normalizedEventDate = new Date(
            eventDate.getUTCFullYear(),
            eventDate.getUTCMonth(),
            eventDate.getUTCDate()
          );
          if (normalizedEventDate >= now && normalizedEventDate <= sixtyDaysFromNow) {
            emptyUpcoming.push({
              id: wishlist.id,
              name: wishlist.name,
              type: wishlist.type,
              eventDate: normalizedEventDate,
              eventName: wishlist.event.name,
            });
          }
        }
        // Check birthday wishlists
        else if (wishlist.type === WishlistType.BIRTHDAY && isBirthdayUpcoming && nextBirthdayDate) {
          emptyUpcoming.push({
            id: wishlist.id,
            name: wishlist.name,
            type: wishlist.type,
            eventDate: nextBirthdayDate,
            eventName: 'Your Birthday',
          });
        }
      }

      // Sort by event date (earliest first)
      emptyUpcoming.sort((a, b) => {
        if (!a.eventDate) return 1;
        if (!b.eventDate) return -1;
        return a.eventDate.getTime() - b.eventDate.getTime();
      });

      return emptyUpcoming;
    }),

  /**
   * List wishlists from other users that the current user has access to.
   * Returns wishlists from:
   * 1. Users in the same groups as the current user (for events)
   * 2. Birthday wishlists from groups that have birthdays enabled
   *
   * Excludes the current user's own wishlists.
   */
  listShared: protectedProcedure
    .query(async ({ ctx }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Get all groups the current user is a member of
      const userMemberships = await ctx.em.find(
        GroupMembership,
        { user },
        { populate: ['group'] }
      );

      if (userMemberships.length === 0) {
        return [];
      }

      const groupIds = userMemberships.map(m => m.group.id);

      // Create a map of group settings for quick lookup
      const groupSettingsMap = new Map<string, { enableBirthdays: boolean; name: string; avatarUrl?: string }>();
      for (const m of userMemberships) {
        groupSettingsMap.set(m.group.id, {
          enableBirthdays: m.group.settings?.enableBirthdays ?? false,
          name: m.group.name,
          avatarUrl: m.group.avatarUrl,
        });
      }

      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const nowTime = now.getTime();

      // Find all EVENT wishlists for events in user's groups (excluding user's own)
      const eventWishlists = await ctx.em.find(
        Wishlist,
        {
          event: { group: { id: { $in: groupIds } }, isActive: true, deletedAt: null },
          owner: { id: { $ne: user.id } },
          status: WishlistStatus.ACTIVE,
        },
        { populate: ['owner', 'event', 'event.group'] }
      );

      // Find all birthday wishlists from users in groups with birthdays enabled
      const birthdayEnabledGroupIds = Array.from(groupSettingsMap.entries())
        .filter(([, settings]) => settings.enableBirthdays)
        .map(([id]) => id);

      let birthdayWishlists: Wishlist[] = [];
      if (birthdayEnabledGroupIds.length > 0) {
        // Get all members in birthday-enabled groups
        const membersInBirthdayGroups = await ctx.em.find(
          GroupMembership,
          { group: { id: { $in: birthdayEnabledGroupIds } }, user: { id: { $ne: user.id } } },
          { populate: ['user', 'group'] }
        );

        // Get unique user IDs
        const memberUserIds = [...new Set(membersInBirthdayGroups.map(m => m.user.id))];

        if (memberUserIds.length > 0) {
          birthdayWishlists = await ctx.em.find(
            Wishlist,
            {
              owner: { id: { $in: memberUserIds } },
              type: WishlistType.BIRTHDAY,
              status: WishlistStatus.ACTIVE,
            },
            { populate: ['owner'] }
          );
        }
      }

      // Combine all wishlists
      const allWishlists = [...eventWishlists, ...birthdayWishlists];

      if (allWishlists.length === 0) {
        return [];
      }

      // Get item counts for all wishlists (excluding drafts)
      const wishlistIds = allWishlists.map(w => w.id);
      const allItems = await ctx.em.find(Item, {
        wishlist: { id: { $in: wishlistIds } },
        isDraft: false,
      });
      const itemCountByWishlist = new Map<string, number>();
      for (const item of allItems) {
        const count = itemCountByWishlist.get(item.wishlist.id) || 0;
        itemCountByWishlist.set(item.wishlist.id, count + 1);
      }

      // Get dib counts
      const allItemIds = allItems.map(i => i.id);
      const claimedCountByWishlist = new Map<string, number>();
      if (allItemIds.length > 0) {
        const allDibs = await ctx.em.find(Dib, {
          item: { id: { $in: allItemIds } },
        });
        const itemToWishlistMap = new Map<string, string>();
        for (const item of allItems) {
          itemToWishlistMap.set(item.id, item.wishlist.id);
        }
        const claimedItemsByWishlist = new Map<string, Set<string>>();
        for (const dib of allDibs) {
          if (!dib.item) continue;
          const wishlistId = itemToWishlistMap.get(dib.item.id);
          if (wishlistId) {
            const claimedItems = claimedItemsByWishlist.get(wishlistId) || new Set();
            claimedItems.add(dib.item.id);
            claimedItemsByWishlist.set(wishlistId, claimedItems);
          }
        }
        for (const [wishlistId, claimedItems] of claimedItemsByWishlist) {
          claimedCountByWishlist.set(wishlistId, claimedItems.size);
        }
      }

      // Get memberships for effective display names
      const ownerIds = [...new Set(allWishlists.map(w => w.owner.id))];
      const allMemberships = await ctx.em.find(GroupMembership, {
        user: { id: { $in: ownerIds } },
        group: { id: { $in: groupIds } },
      });

      // Create membership lookup by owner+group
      const membershipMap = new Map<string, GroupMembership>();
      for (const m of allMemberships) {
        membershipMap.set(`${m.user.id}-${m.group.id}`, m);
      }

      // Helper function to get next birthday date
      const getNextBirthdayDate = (birthDate: Date): Date => {
        const bd = birthDate instanceof Date ? birthDate : new Date(birthDate);
        const birthMonth = bd.getUTCMonth();
        const birthDay = bd.getUTCDate();
        const today = new Date();
        const thisYearBirthday = new Date(today.getFullYear(), birthMonth, birthDay);
        if (thisYearBirthday < today) {
          thisYearBirthday.setFullYear(today.getFullYear() + 1);
        }
        return thisYearBirthday;
      };

      // Build results
      const results = allWishlists.map((wishlist) => {
        const event = wishlist.event;
        const group = event?.group;

        // Find appropriate membership for display name
        let ownerMembership: GroupMembership | null = null;
        if (group) {
          ownerMembership = membershipMap.get(`${wishlist.owner.id}-${group.id}`) ?? null;
        } else {
          // For birthday wishlists, find any membership
          for (const gId of groupIds) {
            const m = membershipMap.get(`${wishlist.owner.id}-${gId}`);
            if (m) {
              ownerMembership = m;
              break;
            }
          }
        }

        // Calculate event date
        let eventDate: Date | null = null;
        let daysUntil: number | null = null;

        if (event?.startDate) {
          eventDate = new Date(event.startDate);
          eventDate.setHours(0, 0, 0, 0);
          daysUntil = Math.floor((eventDate.getTime() - nowTime) / (1000 * 60 * 60 * 24));
        } else if (wishlist.type === WishlistType.BIRTHDAY && wishlist.owner.birthDate) {
          eventDate = getNextBirthdayDate(wishlist.owner.birthDate);
          daysUntil = Math.floor((eventDate.getTime() - nowTime) / (1000 * 60 * 60 * 24));
        }

        const totalItems = itemCountByWishlist.get(wishlist.id) || 0;
        const claimedItems = claimedCountByWishlist.get(wishlist.id) || 0;

        return {
          id: wishlist.id,
          name: wishlist.name,
          type: wishlist.type,
          ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
          ownerId: wishlist.owner.id,
          event: event ? {
            id: event.id,
            name: event.name,
            icon: event.icon,
            startDate: event.startDate,
            listMode: event.listMode,
          } : null,
          group: group ? {
            id: group.id,
            name: group.name,
            avatarUrl: group.avatarUrl,
          } : null,
          eventDate,
          daysUntil,
          totalItems,
          claimedItems,
          remainingItems: totalItems - claimedItems,
        };
      });

      // Filter to upcoming wishlists (within 90 days or past 7 days for recent)
      const filteredResults = results.filter(r => {
        if (r.daysUntil === null) return true; // Include wishlists without dates
        return r.daysUntil >= -7 && r.daysUntil <= 90;
      });

      // Sort by event date (soonest first, then by name)
      filteredResults.sort((a, b) => {
        if (a.eventDate && b.eventDate) {
          return a.eventDate.getTime() - b.eventDate.getTime();
        }
        if (a.eventDate) return -1;
        if (b.eventDate) return 1;
        return (a.ownerEffectiveDisplayName || '').localeCompare(b.ownerEffectiveDisplayName || '');
      });

      return filteredResults;
    }),
});
