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
   * Get the linked list for a parent wishlist
   * Returns the linked wishlist's items with dib information
   * Anyone who can view the parent wishlist can see its linked items
   */
  getLinkedList: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the parent wishlist (visibility check is done at the page level)
      const parentWishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!parentWishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      const isOwner = parentWishlist.owner.id === user?.id;

      // Get the link with the linked wishlist
      const link = await em.findOne(
        WishlistLink,
        { parentWishlist: { id: input.wishlistId } },
        { populate: ['linkedWishlist', 'linkedWishlist.owner'] }
      );

      if (!link) {
        return null;
      }

      // Get all items from the linked wishlist with dibs
      const linkedWishlist = link.linkedWishlist;
      const items = await em.find(
        Item,
        { wishlist: { id: linkedWishlist.id } },
        {
          populate: ['dibs', 'dibs.user', 'dibs.group'],
          orderBy: { sortOrder: 'ASC' },
        }
      );

      // Transform items to include dib status
      // For non-owners, hide detailed dib info but show claim status
      const transformedItems = items.map((item: any) => {
        const dibsArray = Array.isArray(item.dibs) ? item.dibs : item.dibs?.getItems?.() || [];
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
          // Include dibs info - all viewers need to see dib details to interact
          dibs: dibsArray.map((d: any) => ({
            id: d.id,
            type: d.type,
            quantity: d.quantity,
            purchased: d.purchased,
            userId: d.user?.id,
            groupId: d.group?.id,
            user: d.user ? { email: d.user.email, displayName: d.user.displayName } : undefined,
          })),
          hasDibs: dibsArray.length > 0,
          hasNonMutualGroupDib: false, // Will be computed based on group membership
          totalClaimed,
        };
      });

      return {
        linkId: link.id,
        linkedWishlist: {
          id: linkedWishlist.id,
          name: linkedWishlist.name,
          type: linkedWishlist.type,
          ownerId: linkedWishlist.owner.id,
          ownerDisplayName: linkedWishlist.owner.displayName,
          ownerEmail: linkedWishlist.owner.email,
        },
        items: transformedItems,
        createdAt: link.createdAt,
        isOwner,
      };
    }),

  /**
   * Get available wishlists that can be linked to the parent wishlist
   * Returns personal wishlists owned by the user that are not archived and not already linked
   */
  getAvailableToLink: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the parent wishlist to verify ownership
      const parentWishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!parentWishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      if (parentWishlist.owner.id !== user?.id) {
        return [];
      }

      // Check if parent wishlist has collaborators (linking not allowed on collaborative lists)
      const parentHasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistId },
      });
      if (parentHasCollaborators > 0) {
        return []; // Cannot link to a collaborative list
      }

      // Check if parent already has a linked list
      const existingLink = await em.findOne(WishlistLink, {
        parentWishlist: { id: input.wishlistId },
      });

      if (existingLink) {
        return []; // Already has a linked list
      }

      // Get all personal wishlists owned by user that:
      // 1. Are not archived
      // 2. Are PERSONAL type (BIRTHDAY or CUSTOM, not EVENT)
      // 3. Are not the parent wishlist itself
      // 4. Are not already linked as a child somewhere else (only for current user's wishlists)
      // 5. Would not create a circular link

      // Only exclude wishlists owned by the current user that are already linked elsewhere
      const linkedAsChildIds = await em
        .createQueryBuilder(WishlistLink, 'wl')
        .select('wl.linked_wishlist_id')
        .join('wl.linkedWishlist', 'lw')
        .where({ 'lw.owner': user?.id })
        .getResultList();

      const excludeIds = [
        input.wishlistId,
        ...linkedAsChildIds.map((l: any) => l.linked_wishlist_id),
      ];

      const availableWishlists = await em.find(
        Wishlist,
        {
          owner: { id: user?.id },
          status: WishlistStatus.ACTIVE,
          type: { $in: [WishlistType.BIRTHDAY, WishlistType.CUSTOM] },
          id: { $nin: excludeIds },
        },
        {
          orderBy: { name: 'ASC' },
        }
      );

      // Also exclude any wishlist that has this parent as a linked list (prevent circular)
      const parentAsLinked = await em.findOne(WishlistLink, {
        linkedWishlist: { id: input.wishlistId },
      });

      let filteredWishlists = parentAsLinked
        ? availableWishlists.filter((w) => w.id !== parentAsLinked.parentWishlist.id)
        : availableWishlists;

      // Exclude wishlists that have collaborators
      const wishlistsWithCollaborators = await em.find(WishlistCollaborator, {
        wishlist: { id: { $in: filteredWishlists.map((w) => w.id) } },
      });
      const collaborativeWishlistIds = new Set(wishlistsWithCollaborators.map((c) => c.wishlist.id));
      filteredWishlists = filteredWishlists.filter((w) => !collaborativeWishlistIds.has(w.id));

      // Get item counts for all wishlists
      const wishlistsWithCounts = await Promise.all(
        filteredWishlists.map(async (w) => {
          const itemCount = await em.count(Item, { wishlist: { id: w.id } });
          return {
            id: w.id,
            name: w.name,
            type: w.type,
            itemCount,
          };
        })
      );

      return wishlistsWithCounts;
    }),

  /**
   * Link a wishlist to a parent wishlist
   */
  linkWishlist: protectedProcedure
    .input(
      z.object({
        parentWishlistId: z.string().uuid(),
        linkedWishlistId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Verify parent wishlist ownership
      const parentWishlist = await em.findOne(
        Wishlist,
        { id: input.parentWishlistId },
        { populate: ['owner'] }
      );

      if (!parentWishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Parent wishlist not found' });
      }

      if (parentWishlist.owner.id !== user?.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      // Verify linked wishlist ownership and type
      const linkedWishlist = await em.findOne(
        Wishlist,
        { id: input.linkedWishlistId },
        { populate: ['owner'] }
      );

      if (!linkedWishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Linked wishlist not found' });
      }

      if (linkedWishlist.owner.id !== user?.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You can only link your own wishlists' });
      }

      // Verify it's a personal list (not EVENT type)
      if (linkedWishlist.type === WishlistType.EVENT) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot link event wishlists. Only personal lists can be linked.',
        });
      }

      // Check if either wishlist has collaborators (linking not allowed on collaborative lists)
      const parentHasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.parentWishlistId },
      });
      const linkedHasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.linkedWishlistId },
      });

      if (parentHasCollaborators > 0 || linkedHasCollaborators > 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot link wishlists that have collaborators. Remove collaborators first.',
        });
      }

      // Check for existing link on parent
      const existingLink = await em.findOne(WishlistLink, {
        parentWishlist: { id: input.parentWishlistId },
      });

      if (existingLink) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This wishlist already has a linked list. Unlink it first.',
        });
      }

      // Check if linked wishlist is already linked elsewhere
      const alreadyLinked = await em.findOne(WishlistLink, {
        linkedWishlist: { id: input.linkedWishlistId },
      });

      if (alreadyLinked) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This list is already linked to another wishlist.',
        });
      }

      // Check for circular reference
      const wouldCreateCircle = await em.findOne(WishlistLink, {
        parentWishlist: { id: input.linkedWishlistId },
        linkedWishlist: { id: input.parentWishlistId },
      });

      if (wouldCreateCircle) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot create circular link.',
        });
      }

      // Prevent self-linking
      if (input.parentWishlistId === input.linkedWishlistId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot link a wishlist to itself.',
        });
      }

      // Create the link
      const link = em.create(WishlistLink, {
        parentWishlist: em.getReference(Wishlist, input.parentWishlistId),
        linkedWishlist: em.getReference(Wishlist, input.linkedWishlistId),
        createdAt: new Date(),
      });

      await em.persistAndFlush(link);

      return { success: true, linkId: link.id };
    }),

  /**
   * Unlink a wishlist from its parent
   */
  unlinkWishlist: protectedProcedure
    .input(z.object({ parentWishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Verify parent wishlist ownership
      const parentWishlist = await em.findOne(
        Wishlist,
        { id: input.parentWishlistId },
        { populate: ['owner'] }
      );

      if (!parentWishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      if (parentWishlist.owner.id !== user?.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not authorized' });
      }

      // Find and delete the link
      const link = await em.findOne(WishlistLink, {
        parentWishlist: { id: input.parentWishlistId },
      });

      if (!link) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'No linked list found' });
      }

      await em.removeAndFlush(link);

      return { success: true };
    }),

  /**
   * Get birthday-to-event wishlist links for a group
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

      // Find all WishlistLinks where:
      // - parentWishlist is an EVENT wishlist for an event in this group
      // - linkedWishlist is a BIRTHDAY wishlist
      const links = await em.find(
        WishlistLink,
        {
          parentWishlist: {
            type: WishlistType.EVENT,
            event: { group: { id: input.groupId }, isActive: true },
            status: WishlistStatus.ACTIVE,
          },
          linkedWishlist: {
            type: WishlistType.BIRTHDAY,
            status: WishlistStatus.ACTIVE,
          },
        },
        {
          populate: ['parentWishlist.event', 'linkedWishlist.owner'],
        }
      );

      // Return mapping: birthdayOwnerId -> eventId
      return links.map((link) => ({
        birthdayWishlistId: link.linkedWishlist.id,
        birthdayOwnerId: link.linkedWishlist.owner.id,
        eventId: link.parentWishlist.event!.id,
      }));
    }),

  /**
   * Get available event wishlists that a birthday/custom list can be linked to
   * Returns events grouped by group, with info about whether birthdays are enabled
   * Used when linking FROM a birthday list TO an event
   */
  getAvailableEventsToLinkTo: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Get the wishlist to verify ownership and type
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

      // Only BIRTHDAY or CUSTOM wishlists can be linked to events
      if (wishlist.type === WishlistType.EVENT) {
        return { groups: [] };
      }

      // Check if wishlist has collaborators (linking not allowed on collaborative lists)
      const hasCollaborators = await em.count(WishlistCollaborator, {
        wishlist: { id: input.wishlistId },
      });
      if (hasCollaborators > 0) {
        return { groups: [] };
      }

      // Check if already linked somewhere
      const existingLink = await em.findOne(WishlistLink, {
        linkedWishlist: { id: input.wishlistId },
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

        // Filter out wishlists that already have a linked list
        const wishlistIds = userEventWishlists.map((w) => w.id);
        const existingLinks = await em.find(WishlistLink, {
          parentWishlist: { id: { $in: wishlistIds } },
        });
        const linkedWishlistIds = new Set(existingLinks.map((l) => l.parentWishlist.id));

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

  /**
   * Get parent wishlists that link to this wishlist as a child
   * Returns minimal data needed for display (parent wishlist names and IDs)
   * Used to show contextual banner on child wishlist pages
   * Only returns parent wishlists the viewer has access to
   */
  getParentLinks: publicProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { em, user } = ctx;

      // Find all WishlistLinks where this wishlist is the linkedWishlist (child)
      const links = await em.find(
        WishlistLink,
        { linkedWishlist: { id: input.wishlistId } },
        { populate: ['parentWishlist', 'parentWishlist.owner', 'parentWishlist.event', 'parentWishlist.event.group'] }
      );

      if (links.length === 0) {
        return [];
      }

      // Get the viewer
      const viewer = user?.email ? await em.findOne(User, { email: user.email }) : null;

      // Get viewer's group memberships for access control
      const viewerGroupIds = new Set<string>();
      if (viewer) {
        const viewerMemberships = await em.find(GroupMembership, { user: viewer }, { populate: ['group'] });
        viewerMemberships.forEach((m) => viewerGroupIds.add(m.group.id));
      }

      // Filter links to only those the viewer can access
      const accessibleLinks = links.filter((link) => {
        const parent = link.parentWishlist;
        const isOwner = viewer?.id === parent.owner.id;

        // Owner can always see their own wishlists
        if (isOwner) return true;

        // Check visibility rules
        if (parent.visibility === WishlistVisibility.PUBLIC) {
          return true;
        }

        if (parent.visibility === WishlistVisibility.PRIVATE) {
          // For EVENT wishlists, allow group members
          if (parent.type === WishlistType.EVENT && parent.event?.group) {
            return viewerGroupIds.has(parent.event.group.id);
          }
          return false;
        }

        if (parent.visibility === WishlistVisibility.ALL_MY_GROUPS || parent.visibility === WishlistVisibility.GROUPS_AND_LINK) {
          // For EVENT wishlists, check if viewer is in the event's group
          if (parent.type === WishlistType.EVENT && parent.event?.group) {
            return viewerGroupIds.has(parent.event.group.id);
          }
          // For non-event wishlists, would need to check shared groups with owner
          // but parent wishlists are typically EVENT type, so this is rare
          return false;
        }

        return false;
      });

      if (accessibleLinks.length === 0) {
        return [];
      }

      // Get item counts for each accessible parent wishlist
      const parentIds = accessibleLinks.map((link) => link.parentWishlist.id);
      const itemCounts = await Promise.all(
        parentIds.map(async (parentId) => {
          const count = await em.count(Item, { wishlist: { id: parentId } });
          return { parentId, count };
        })
      );
      const countMap = new Map(itemCounts.map((ic) => [ic.parentId, ic.count]));

      // Return minimal data: parent wishlist ID, name, event name, and item count
      return accessibleLinks.map((link) => ({
        id: link.parentWishlist.id,
        name: link.parentWishlist.name,
        eventName: link.parentWishlist.event?.name || null,
        itemCount: countMap.get(link.parentWishlist.id) || 0,
      }));
    }),
});
