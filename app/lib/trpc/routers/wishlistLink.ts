import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from '../init';
import { TRPCError } from '@trpc/server';
import { WishlistLink } from '@/entities/wishlist/WishlistLink.entity';
import { Wishlist, WishlistType, WishlistStatus, WishlistVisibility } from '@/entities/wishlist/Wishlist.entity';
import { WishlistCollaborator } from '@/entities/wishlist/WishlistCollaborator.entity';
import { Item } from '@/entities/item/Item.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { Group } from '@/entities/group/Group.entity';
import { Event } from '@/entities/event/Event.entity';
import { User } from '@/entities/user/User.entity';

export const wishlistLinkRouter = router({
  /**
   * Get the linked list for a wishlist (symmetric - looks in both directions)
   * Returns the linked wishlist's items with dib information
   * Anyone who can view the wishlist can see its linked items
   */
  getLinkedList: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the wishlist (visibility check is done at the page level)
      const wishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      const isOwner = wishlist.owner.id === user?.id;

      // Get the link - check both sides (symmetric)
      const link = await em.findOne(
        WishlistLink,
        {
          $or: [
            { wishlistA: { id: input.wishlistId } },
            { wishlistB: { id: input.wishlistId } },
          ],
        },
        { populate: ['wishlistA', 'wishlistA.owner', 'wishlistB', 'wishlistB.owner'] }
      );

      if (!link) {
        return null;
      }

      // Determine which wishlist is the "other" one (the linked one)
      const linkedWishlist = link.wishlistA.id === input.wishlistId
        ? link.wishlistB
        : link.wishlistA;

      // PRIVACY: Check if viewer owns the linked wishlist - they should NOT see dib info
      // This prevents owners from seeing which of their items have been dibbed (spoils the surprise)
      const isLinkedWishlistOwner = linkedWishlist.owner.id === user?.id;

      // Privacy protection: When a public list links to a private/group-restricted list,
      // we must protect the identities of group members from public viewers.
      // However, if the viewer shares a mutual group with a dibber, they can see that dibber's identity.
      const viewingWishlist = wishlist;

      // Only PUBLIC visibility is truly public - MUTUAL_GROUP_MEMBERS and GROUPS_AND_LINK require group membership
      const viewingIsPublic = viewingWishlist.visibility === WishlistVisibility.PUBLIC;

      // EVENT wishlists are implicitly group-private (only visible to event group members)
      // MUTUAL_GROUP_MEMBERS and deprecated GROUPS_AND_LINK are also private (require group membership)
      const linkedIsPrivate =
        linkedWishlist.type === WishlistType.EVENT ||
        linkedWishlist.visibility !== WishlistVisibility.PUBLIC;

      const needsPrivacyProtection = viewingIsPublic && linkedIsPrivate;

      // Get viewer's group memberships to check for mutual groups with dibbers
      // This allows identity to be shown if viewer shares a group with the dibber
      let viewerGroupIds: Set<string> = new Set();
      if (needsPrivacyProtection && user) {
        const viewerMemberships = await em.find(GroupMembership, {
          user: { id: user.id },
        });
        viewerGroupIds = new Set(viewerMemberships.map((m) => m.group.id));
      }

      const items = await em.find(
        Item,
        { wishlist: { id: linkedWishlist.id } },
        {
          populate: ['dibs', 'dibs.user', 'dibs.group'],
          orderBy: { sortOrder: 'ASC' },
        }
      );

      // Build a map of user IDs to their group IDs for mutual group checking
      // This allows us to show identity only if viewer shares a group with that user
      let userGroupsMap: Map<string, Set<string>> = new Map();
      if (needsPrivacyProtection && user && viewerGroupIds.size > 0) {
        // Collect all unique user IDs we need to check (dibbers + linked list owner)
        const userIdsToCheck = new Set<string>();
        userIdsToCheck.add(linkedWishlist.owner.id); // Include linked list owner

        for (const item of items) {
          const dibsArray = Array.isArray(item.dibs) ? item.dibs : item.dibs?.getItems?.() || [];
          for (const dib of dibsArray) {
            if (dib.user?.id) {
              userIdsToCheck.add(dib.user.id);
            }
          }
        }

        // Fetch group memberships for all users we need to check
        if (userIdsToCheck.size > 0) {
          const memberships = await em.find(GroupMembership, {
            user: { id: { $in: [...userIdsToCheck] } },
          });
          for (const membership of memberships) {
            const usrId = membership.user.id;
            if (!userGroupsMap.has(usrId)) {
              userGroupsMap.set(usrId, new Set());
            }
            userGroupsMap.get(usrId)!.add(membership.group.id);
          }
        }
      }

      // Helper to check if viewer shares a group with a specific user
      const viewerSharesGroupWith = (userId: string | undefined): boolean => {
        if (!userId || !needsPrivacyProtection) return true; // No protection needed
        const userGroups = userGroupsMap.get(userId);
        if (!userGroups) return false;
        for (const groupId of userGroups) {
          if (viewerGroupIds.has(groupId)) return true;
        }
        return false;
      };

      // Transform items to include dib status
      // PRIVACY: Linked wishlist owners should NOT see any dib information
      // This prevents them from seeing which of their items have been dibbed (spoils the surprise)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const transformedItems = items.map((item: any) => {
        const dibsArray = Array.isArray(item.dibs) ? item.dibs : item.dibs?.getItems?.() || [];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const totalClaimed = dibsArray.reduce((sum: number, d: any) => sum + (d.quantity || 1), 0);

        return {
          id: item.id,
          name: item.name,
          notes: item.notes,
          url: item.url,
          price: item.price,
          quantity: item.quantity,
          priority: item.priority,
          sortOrder: item.sortOrder,
          thumbnailUrl: item.thumbnailUrl,
          size: item.size,
          color: item.color,
          colorHex: item.colorHex,
          createdAt: item.createdAt,
          // PRIVACY: Hide all dib info from linked wishlist owners
          // For others: show dib details, with identity filtered based on mutual group membership
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dibs: isLinkedWishlistOwner ? [] : dibsArray.map((d: any) => {
            const canSeeIdentity = viewerSharesGroupWith(d.user?.id);
            return {
              id: d.id,
              type: d.type,
              quantity: d.quantity,
              purchased: d.purchased,
              // Show user identity only if not privacy protected OR viewer shares a group with dibber
              userId: canSeeIdentity ? d.user?.id : undefined,
              groupId: d.group?.id,
              user: canSeeIdentity && d.user ? { email: d.user.email, displayName: d.user.displayName } : undefined,
            };
          }),
          hasDibs: isLinkedWishlistOwner ? false : dibsArray.length > 0,
          hasNonMutualGroupDib: false, // Will be computed based on group membership
          totalClaimed: isLinkedWishlistOwner ? 0 : totalClaimed,
        };
      });

      // Check if viewer can see the linked list owner's identity
      // They can if they share a mutual group with the owner
      const canSeeOwnerIdentity = viewerSharesGroupWith(linkedWishlist.owner.id);

      return {
        linkId: link.id,
        linkedWishlist: {
          id: linkedWishlist.id,
          name: linkedWishlist.name,
          type: linkedWishlist.type,
          ownerId: linkedWishlist.owner.id,
          // Show owner identity only if not privacy protected OR viewer shares a group with owner
          ownerDisplayName: canSeeOwnerIdentity ? linkedWishlist.owner.displayName : null,
          ownerEmail: canSeeOwnerIdentity ? linkedWishlist.owner.email : undefined,
        },
        items: transformedItems,
        createdAt: link.createdAt,
        isOwner,
        isPrivacyProtected: needsPrivacyProtection,
      };
    }),

  /**
   * Get available wishlists that can be linked to this wishlist (symmetric)
   * Returns wishlists owned by the user that are not archived and not already linked
   */
  getAvailableToLink: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the wishlist to verify ownership
      const wishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      if (wishlist.owner.id !== user?.id) {
        return [];
      }

      // Check if wishlist has collaborators (linking not allowed on collaborative lists)
      const hasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistId },
      });
      if (hasCollaborators > 0) {
        return []; // Cannot link to a collaborative list
      }

      // Check if already has a linked list (check both sides - symmetric)
      const existingLink = await em.findOne(WishlistLink, {
        $or: [
          { wishlistA: { id: input.wishlistId } },
          { wishlistB: { id: input.wishlistId } },
        ],
      });

      if (existingLink) {
        return []; // Already has a linked list
      }

      // Get all wishlists owned by user that:
      // 1. Are not archived
      // 2. Are not the current wishlist itself
      // 3. Are not already linked to something else

      // Find all wishlists owned by user that are part of ANY link
      const userLinks = await em.find(
        WishlistLink,
        {
          $or: [
            { wishlistA: { owner: { id: user?.id } } },
            { wishlistB: { owner: { id: user?.id } } },
          ],
        },
        { populate: ['wishlistA', 'wishlistB'] }
      );

      // Collect all wishlist IDs that are already linked
      const linkedIds = new Set<string>();
      for (const link of userLinks) {
        if (link.wishlistA.owner?.id === user?.id) linkedIds.add(link.wishlistA.id);
        if (link.wishlistB.owner?.id === user?.id) linkedIds.add(link.wishlistB.id);
      }

      const excludeIds = [input.wishlistId, ...linkedIds];

      const availableWishlists = await em.find(
        Wishlist,
        {
          owner: { id: user?.id },
          status: WishlistStatus.ACTIVE,
          id: { $nin: excludeIds },
        },
        {
          orderBy: { name: 'ASC' },
          populate: ['event'],
        }
      );

      // Exclude wishlists that have collaborators
      const wishlistsWithCollaborators = await em.find(WishlistCollaborator, {
        wishlist: { id: { $in: availableWishlists.map((w) => w.id) } },
      });
      const collaborativeWishlistIds = new Set(wishlistsWithCollaborators.map((c) => c.wishlist.id));
      const filteredWishlists = availableWishlists.filter((w) => !collaborativeWishlistIds.has(w.id));

      // Get item counts for all wishlists (excluding drafts)
      const wishlistsWithCounts = await Promise.all(
        filteredWishlists.map(async (w) => {
          const itemCount = await em.count(Item, { wishlist: { id: w.id }, isDraft: false });
          return {
            id: w.id,
            name: w.name,
            type: w.type,
            itemCount,
            eventName: w.event?.name ?? null,
            eventIcon: w.event?.icon ?? null,
          };
        })
      );

      return wishlistsWithCounts;
    }),

  /**
   * Link two wishlists together (symmetric)
   * Either wishlist can initiate the link, either can unlink
   */
  linkWishlist: protectedProcedure
    .input(
      z.object({
        wishlistAId: z.string().uuid(),
        wishlistBId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Verify first wishlist ownership
      const wishlistA = await em.findOne(
        Wishlist,
        { id: input.wishlistAId },
        { populate: ['owner'] }
      );

      if (!wishlistA) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'First wishlist not found' });
      }

      if (wishlistA.owner.id !== user?.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      // Verify second wishlist ownership
      const wishlistB = await em.findOne(
        Wishlist,
        { id: input.wishlistBId },
        { populate: ['owner'] }
      );

      if (!wishlistB) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Second wishlist not found' });
      }

      if (wishlistB.owner.id !== user?.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You can only link your own wishlists' });
      }

      // Check if either wishlist has collaborators (linking not allowed on collaborative lists)
      const aHasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistAId },
      });
      const bHasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistBId },
      });

      if (aHasCollaborators > 0 || bHasCollaborators > 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot link wishlists that have collaborators. Remove collaborators first.',
        });
      }

      // Check if either wishlist is already linked to something (check both sides)
      const existingLinkA = await em.findOne(WishlistLink, {
        $or: [
          { wishlistA: { id: input.wishlistAId } },
          { wishlistB: { id: input.wishlistAId } },
        ],
      });

      if (existingLinkA) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This wishlist already has a linked list. Unlink it first.',
        });
      }

      const existingLinkB = await em.findOne(WishlistLink, {
        $or: [
          { wishlistA: { id: input.wishlistBId } },
          { wishlistB: { id: input.wishlistBId } },
        ],
      });

      if (existingLinkB) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'The target wishlist is already linked to another wishlist.',
        });
      }

      // Prevent self-linking
      if (input.wishlistAId === input.wishlistBId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot link a wishlist to itself.',
        });
      }

      // Create the link
      const link = em.create(WishlistLink, {
        wishlistA: em.getReference(Wishlist, input.wishlistAId),
        wishlistB: em.getReference(Wishlist, input.wishlistBId),
        createdAt: new Date(),
      });

      await em.persistAndFlush(link);

      return { success: true, linkId: link.id };
    }),

  /**
   * Unlink a wishlist (symmetric - either owner can unlink)
   */
  unlinkWishlist: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Find the link (check both sides - symmetric)
      const link = await em.findOne(
        WishlistLink,
        {
          $or: [
            { wishlistA: { id: input.wishlistId } },
            { wishlistB: { id: input.wishlistId } },
          ],
        },
        { populate: ['wishlistA', 'wishlistA.owner', 'wishlistB', 'wishlistB.owner'] }
      );

      if (!link) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'No linked list found' });
      }

      // Verify ownership of either wishlist (either owner can unlink)
      const isOwnerA = link.wishlistA.owner.id === user?.id;
      const isOwnerB = link.wishlistB.owner.id === user?.id;

      if (!isOwnerA && !isOwnerB) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      await em.removeAndFlush(link);

      return { success: true };
    }),

  /**
   * Get birthday-to-event wishlist links for a group (symmetric)
   * Returns which birthday wishlists are linked to which event wishlists
   * Used to show nested birthday cards under event cards on the group page
   */
  getBirthdayEventLinks: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Verify user is a group member
      const membership = await em.findOne(GroupMembership, {
        user: { email: user?.email },
        group: { id: input.groupId },
      });

      if (!membership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You must be a member of this group',
        });
      }

      // Find all WishlistLinks where one side is an EVENT wishlist in this group
      // and the other is a BIRTHDAY wishlist (check both directions)
      const allLinks = await em.find(
        WishlistLink,
        {
          $or: [
            // wishlistA is EVENT, wishlistB is BIRTHDAY
            {
              wishlistA: {
                type: WishlistType.EVENT,
                event: { group: { id: input.groupId }, isActive: true },
                status: WishlistStatus.ACTIVE,
              },
              wishlistB: {
                type: WishlistType.BIRTHDAY,
                status: WishlistStatus.ACTIVE,
              },
            },
            // wishlistB is EVENT, wishlistA is BIRTHDAY
            {
              wishlistB: {
                type: WishlistType.EVENT,
                event: { group: { id: input.groupId }, isActive: true },
                status: WishlistStatus.ACTIVE,
              },
              wishlistA: {
                type: WishlistType.BIRTHDAY,
                status: WishlistStatus.ACTIVE,
              },
            },
          ],
        },
        {
          populate: ['wishlistA', 'wishlistA.event', 'wishlistA.owner', 'wishlistB', 'wishlistB.event', 'wishlistB.owner'],
        }
      );

      // Normalize results - determine which is EVENT and which is BIRTHDAY
      return allLinks.map((link) => {
        const isAEvent = link.wishlistA.type === WishlistType.EVENT;
        const eventWishlist = isAEvent ? link.wishlistA : link.wishlistB;
        const birthdayWishlist = isAEvent ? link.wishlistB : link.wishlistA;

        return {
          birthdayWishlistId: birthdayWishlist.id,
          birthdayOwnerId: birthdayWishlist.owner.id,
          eventId: eventWishlist.event!.id,
        };
      });
    }),

  /**
   * Get available event wishlists that a wishlist can be linked to (symmetric)
   * Returns events grouped by group, with info about whether birthdays are enabled
   */
  getAvailableEventsToLinkTo: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the wishlist to verify ownership
      const wishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Only owner can link their wishlist
      if (wishlist.owner.id !== user?.id) {
        return { groups: [] };
      }

      // Check if wishlist has collaborators (linking not allowed on collaborative lists)
      const hasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistId },
      });
      if (hasCollaborators > 0) {
        return { groups: [] };
      }

      // Check if already linked somewhere (check both sides - symmetric)
      const existingLink = await em.findOne(WishlistLink, {
        $or: [
          { wishlistA: { id: input.wishlistId } },
          { wishlistB: { id: input.wishlistId } },
        ],
      });
      if (existingLink) {
        return { groups: [], alreadyLinked: true };
      }

      // Get all groups the user is a member of
      const memberships = await em.find(
        GroupMembership,
        { user: { id: user?.id } },
        { populate: ['group'] }
      );

      const result: {
        groups: Array<{
          id: string;
          name: string;
          birthdaysEnabled: boolean;
          events: Array<{
            id: string;
            eventId: string;
            eventName: string;
            eventIcon: string | null;
            eventDate: Date;
            wishlistId: string;
            wishlistName: string;
          }>;
        }>;
        alreadyLinked?: boolean;
      } = { groups: [] };

      for (const membership of memberships) {
        const group = membership.group;
        const birthdaysEnabled = group.settings?.enableBirthdays === true;

        // Get upcoming events in this group where user has a wishlist
        const now = new Date();
        const userEventWishlists = await em.find(
          Wishlist,
          {
            owner: { id: user?.id },
            type: WishlistType.EVENT,
            status: WishlistStatus.ACTIVE,
            event: {
              group: { id: group.id },
              isActive: true,
              startDate: { $gte: now },
            },
          },
          {
            populate: ['event'],
            orderBy: { event: { startDate: 'ASC' } },
          }
        );

        // Filter out wishlists that already have a link (check both sides)
        const wishlistIds = userEventWishlists.map((w) => w.id);
        const existingLinks = await em.find(WishlistLink, {
          $or: [
            { wishlistA: { id: { $in: wishlistIds } } },
            { wishlistB: { id: { $in: wishlistIds } } },
          ],
        });

        // Collect IDs of wishlists that are already linked
        const linkedWishlistIds = new Set<string>();
        for (const link of existingLinks) {
          if (wishlistIds.includes(link.wishlistA.id)) linkedWishlistIds.add(link.wishlistA.id);
          if (wishlistIds.includes(link.wishlistB.id)) linkedWishlistIds.add(link.wishlistB.id);
        }

        const availableWishlists = userEventWishlists.filter(
          (w) => !linkedWishlistIds.has(w.id)
        );

        if (availableWishlists.length > 0) {
          result.groups.push({
            id: group.id,
            name: group.name,
            birthdaysEnabled,
            events: availableWishlists.map((w) => ({
              id: w.id,
              eventId: w.event!.id,
              eventName: w.event!.name,
              eventIcon: w.event!.icon || null,
              eventDate: w.event!.startDate,
              wishlistId: w.id,
              wishlistName: w.name,
            })),
          });
        }
      }

      return result;
    }),

});
