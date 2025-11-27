import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from '../init';
import { Item, ItemPriority } from '../../../entities/item/Item.entity';
import { Wishlist } from '../../../entities/wishlist/Wishlist.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { User } from '../../../entities/user/User.entity';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { TRPCError } from '@trpc/server';
import { fetchOpenGraphMetadata } from '../../utils/opengraph-client';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { uploadImage } from '../../storage';
import { NotificationService } from '../../services/notification.service';
import { canManageWishlistItems } from './wishlistCollaborator';

// Schema for thumbnail URLs - allows both full URLs and relative paths (for local uploads)
const thumbnailUrlSchema = z
  .string()
  .max(8000)
  .refine(
    (val) => val === '' || val.startsWith('/uploads/') || z.string().url().safeParse(val).success,
    { message: 'Must be a valid URL or local upload path' }
  );

export const itemRouter = router({
  fetchMetadata: protectedProcedure
    .input(z.object({ url: z.string().url() }))
    .query(async ({ input }) => {
      const metadata = await fetchOpenGraphMetadata(input.url);
      return {
        success: true,
        data: metadata,
      };
    }),

  listByWishlist: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .query(async ({ ctx, input }) => {
      const items = await ctx.em.find(
        Item,
        { wishlist: { id: input.wishlistId } },
        {
          populate: ['wishlist', 'wishlist.event', 'wishlist.event.group', 'addedByUser', 'dibs', 'dibs.user'],
          orderBy: { priority: 'ASC', sortOrder: 'ASC' },
        }
      );

      // Get the group context if this is an event wishlist
      const groupId = items[0]?.wishlist.event?.group?.id;

      // Batch-load all GroupMemberships for this group in a single query
      // This prevents N+1 queries when looking up display names
      let membershipMap: Map<string, GroupMembership> | null = null;
      if (groupId) {
        // Collect all unique user IDs from items and dibs
        const userIds = new Set<string>();
        for (const item of items) {
          if (item.addedByUser) {
            userIds.add(item.addedByUser.id);
          }
          for (const dib of item.dibs.getItems()) {
            userIds.add(dib.user.id);
          }
        }

        // Single query to fetch all memberships for this group
        if (userIds.size > 0) {
          const memberships = await ctx.em.find(GroupMembership, {
            user: { id: { $in: Array.from(userIds) } },
            group: { id: groupId },
          });
          // Create lookup map: userId -> membership
          membershipMap = new Map(memberships.map((m) => [m.user.id, m]));
        }
      }

      // Add effective display names using the pre-loaded membership map (O(1) lookups)
      const itemsWithDisplay = items.map((item) => {
        // Get effective display for addedByUser if present
        let addedByUserDisplay;
        if (item.addedByUser && membershipMap) {
          const membership = membershipMap.get(item.addedByUser.id) ?? null;
          addedByUserDisplay = getEffectiveUserDisplay(item.addedByUser, membership);
        }

        // Get effective display for each dibber
        const dibsWithDisplay = item.dibs.getItems().map((dib) => {
          let dibberDisplay;
          if (membershipMap) {
            const membership = membershipMap.get(dib.user.id) ?? null;
            dibberDisplay = getEffectiveUserDisplay(dib.user, membership);
          }

          return {
            id: dib.id,
            type: dib.type,
            quantity: dib.quantity,
            purchased: dib.purchased,
            purchasedAt: dib.purchasedAt,
            createdAt: dib.createdAt,
            isAnonymousToOutsiders: dib.isAnonymousToOutsiders,
            // Group dib fields
            groupDibId: dib.groupDibId,
            targetParticipants: dib.targetParticipants,
            contributionAmount: dib.contributionAmount,
            allowFlexibleContributions: dib.allowFlexibleContributions,
            deadline: dib.deadline,
            participantPurchased: dib.participantPurchased,
            participantPurchasedAt: dib.participantPurchasedAt,
            participantSettled: dib.participantSettled,
            participantSettledAt: dib.participantSettledAt,
            // User info
            user: {
              id: dib.user.id,
              email: dib.user.email,
              displayName: dib.user.displayName,
            },
            ...(dibberDisplay && {
              userEffectiveDisplayName: dibberDisplay.effectiveDisplayName,
              userEffectiveAvatarUrl: dibberDisplay.effectiveAvatarUrl,
            }),
          };
        });

        return {
          ...item,
          ...(addedByUserDisplay && {
            addedByUserEffectiveDisplayName: addedByUserDisplay.effectiveDisplayName,
            addedByUserEffectiveAvatarUrl: addedByUserDisplay.effectiveAvatarUrl,
          }),
          dibs: dibsWithDisplay,
        };
      });

      return itemsWithDisplay;
    }),

  create: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        name: z.string().min(1).max(200),
        notes: z.string().max(2000).optional(),
        url: z.string().url().max(2000).optional().or(z.literal('')),
        price: z.number().min(0).max(1000000).optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        quantity: z.number().int().min(1).max(100).optional(),
        thumbnailUrl: thumbnailUrlSchema.optional().or(z.literal('')),
        size: z.string().max(100).optional(),
        color: z.string().max(100).optional(),
        colorHex: z.string().max(20).optional(),
        shipDirectlyToOwner: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Authorization: owner or collaborator can add items
      const canManage = await canManageWishlistItems(ctx.em, wishlist.id, ctx.session.user?.id || '');
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can add items',
        });
      }

      const item = new Item(wishlist, input.name);
      if (input.notes) item.notes = input.notes;
      if (input.url) item.url = input.url;
      if (input.price) item.price = input.price;
      if (input.priority) item.priority = input.priority as ItemPriority;
      if (input.quantity) item.quantity = input.quantity;
      if (input.thumbnailUrl) item.thumbnailUrl = input.thumbnailUrl;
      if (input.size) item.size = input.size;
      if (input.color) item.color = input.color;
      if (input.colorHex) item.colorHex = input.colorHex;
      if (input.shipDirectlyToOwner !== undefined) item.shipDirectlyToOwner = input.shipDirectlyToOwner;

      await ctx.em.persistAndFlush(item);
      return item;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).max(200).optional(),
        notes: z.string().max(2000).optional().nullable(),
        url: z.string().url().max(2000).optional().nullable().or(z.literal('')),
        price: z.number().min(0).max(1000000).optional().nullable(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        quantity: z.number().int().min(1).max(100).optional(),
        thumbnailUrl: thumbnailUrlSchema.optional().nullable().or(z.literal('')),
        size: z.string().max(100).optional().nullable(),
        color: z.string().max(100).optional().nullable(),
        colorHex: z.string().max(20).optional().nullable(),
        shipDirectlyToOwner: z.boolean().optional(),
        expectedVersion: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.id }, { populate: ['wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Authorization: owner or collaborator can update items
      const canManage = await canManageWishlistItems(ctx.em, item.wishlist.id, ctx.session.user?.id || '');
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can edit items',
        });
      }

      // Optimistic locking: check version if provided
      if (input.expectedVersion !== undefined && item.version !== input.expectedVersion) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'This item was modified by someone else. Please refresh and try again.',
        });
      }

      // Track price change for group dib handling
      const previousPrice = item.price ? Number(item.price) : 0;
      const newPrice = input.price !== undefined ? (input.price || 0) : previousPrice;
      const priceChanged = input.price !== undefined && previousPrice !== newPrice;

      // Update fields
      if (input.name !== undefined) item.name = input.name;
      if (input.notes !== undefined) item.notes = input.notes || undefined;
      if (input.url !== undefined) item.url = input.url || undefined;
      if (input.price !== undefined) item.price = input.price || undefined;
      if (input.priority !== undefined) item.priority = input.priority as ItemPriority;
      if (input.quantity !== undefined) item.quantity = input.quantity;
      if (input.thumbnailUrl !== undefined) item.thumbnailUrl = input.thumbnailUrl || undefined;
      if (input.size !== undefined) item.size = input.size || undefined;
      if (input.color !== undefined) item.color = input.color || undefined;
      if (input.colorHex !== undefined) item.colorHex = input.colorHex || undefined;
      if (input.shipDirectlyToOwner !== undefined) item.shipDirectlyToOwner = input.shipDirectlyToOwner;

      // Increment version for optimistic locking
      item.version = (item.version || 1) + 1;

      await ctx.em.flush();

      // Handle price change for group dibs
      if (priceChanged) {
        // Find any group dib initiator for this item
        const initiatorDib = await ctx.em.findOne(
          Dib,
          { item, type: DibType.GROUP_INITIATOR },
          { populate: ['user'] }
        );

        if (initiatorDib) {
          const priceDifference = newPrice - previousPrice;

          if (priceDifference > 0) {
            // Price increased: auto-allocate difference to initiator
            const currentContribution = initiatorDib.contributionAmount
              ? Number(initiatorDib.contributionAmount)
              : 0;
            initiatorDib.contributionAmount = currentContribution + priceDifference;
            await ctx.em.flush();
          }
          // For price decreases, we don't auto-adjust - initiator can manually redistribute

          // Always notify initiator about the price change
          await NotificationService.notifyItemPriceChanged(
            ctx.em,
            initiatorDib.user.id,
            item.name,
            previousPrice,
            newPrice,
            item.wishlist.id,
            item.id
          );
        }
      }

      return item;
    }),

  /**
   * Check if an item can be safely deleted (returns warning info if dibs exist)
   */
  checkDelete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.id }, { populate: ['wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Authorization: owner or collaborator can delete items
      const canManage = await canManageWishlistItems(ctx.em, item.wishlist.id, ctx.session.user?.id || '');
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can delete items',
        });
      }

      // Check if item has any dibs
      const dibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });

      if (dibs.length > 0) {
        // Check if any dib has been marked as purchased - this blocks deletion entirely
        const hasPurchasedDib = dibs.some((d) => d.purchased || d.participantPurchased);
        const dibberNames = dibs.map((d) => d.user.displayName);

        if (hasPurchasedDib) {
          return {
            canDelete: false,
            requiresConfirmation: false,
            isPurchased: true,
            dibberNames,
            message: `This item has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          };
        }

        // Not purchased yet - allow deletion with confirmation
        return {
          canDelete: false,
          requiresConfirmation: true,
          isPurchased: false,
          dibberNames,
          message: `This item has been dibbed by ${dibberNames.join(', ')}. Please contact them before deleting.`,
        };
      }

      return {
        canDelete: true,
        requiresConfirmation: false,
        isPurchased: false,
        dibberNames: [],
        message: null,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string(), confirmedContact: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.id }, { populate: ['wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Authorization: owner or collaborator can delete items
      const canManage = await canManageWishlistItems(ctx.em, item.wishlist.id, ctx.session.user?.id || '');
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can delete items',
        });
      }

      // Check if item has any dibs
      const dibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });

      if (dibs.length > 0) {
        // Check if any dib has been marked as purchased - block deletion entirely
        const hasPurchasedDib = dibs.some((d) => d.purchased || d.participantPurchased);
        const dibberNames = dibs.map((d) => d.user.displayName);

        if (hasPurchasedDib) {
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `This item has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          });
        }

        // Not purchased - require confirmation before deletion
        if (!input.confirmedContact) {
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `This item has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          });
        }
      }

      // Delete item (cascade will handle dibs and comments via onDelete: 'cascade' in entity)
      await ctx.em.removeAndFlush(item);
      return { success: true };
    }),

  reorderItems: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        itemId: z.string(),
        newPriority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
        newIndex: z.number().int().min(0), // Position within the priority group
        expectedItemsVersion: z.number().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Fetch the wishlist first for optimistic locking
      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });

      // Optimistic locking for reorder
      if (input.expectedItemsVersion !== undefined && wishlist.itemsVersion !== input.expectedItemsVersion) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Items were reordered by someone else. Please refresh and try again.',
        });
      }

      // Fetch the item being moved
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist.owner'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Authorization: owner or collaborator can reorder items
      const canManage = await canManageWishlistItems(ctx.em, wishlist.id, ctx.session.user?.id || '');
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can reorder items',
        });
      }

      // Update the item's priority if it changed
      const oldPriority = item.priority;
      item.priority = input.newPriority as ItemPriority;

      // Fetch all items in the target priority group (excluding the item being moved)
      const newPriority = input.newPriority as ItemPriority;
      const itemsInTargetPriority = await ctx.em.find(
        Item,
        {
          wishlist: { id: input.wishlistId },
          priority: newPriority,
          id: { $ne: input.itemId },
        },
        { orderBy: { sortOrder: 'ASC' } }
      );

      // Insert the moved item at the new index and recalculate sortOrder
      itemsInTargetPriority.splice(input.newIndex, 0, item);
      itemsInTargetPriority.forEach((itm, index) => {
        itm.sortOrder = index;
      });

      // If priority changed, recalculate sortOrder for the old priority group
      if (oldPriority !== input.newPriority) {
        const itemsInOldPriority = await ctx.em.find(
          Item,
          {
            wishlist: { id: input.wishlistId },
            priority: oldPriority,
          },
          { orderBy: { sortOrder: 'ASC' } }
        );
        itemsInOldPriority.forEach((itm, index) => {
          itm.sortOrder = index;
        });
      }

      // Increment wishlist itemsVersion for optimistic locking
      wishlist.itemsVersion = (wishlist.itemsVersion || 1) + 1;

      await ctx.em.flush();

      // Return all items for the wishlist in sorted order
      const allItems = await ctx.em.find(
        Item,
        { wishlist: { id: input.wishlistId } },
        {
          populate: ['wishlist', 'addedByUser', 'dibs', 'dibs.user'],
          orderBy: { priority: 'ASC', sortOrder: 'ASC' },
        }
      );
      return allItems;
    }),

  // ============================================
  // Bookmarklet Token-based Item Creation
  // ============================================

  // Get wishlists for a user via bookmarklet token (public)
  listWishlistsByToken: publicProcedure
    .input(z.object({ token: z.string().max(64) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      if (!user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Invalid bookmarklet token' });
      }

      const wishlists = await ctx.em.find(
        Wishlist,
        { owner: user },
        { populate: ['event'], orderBy: { name: 'ASC' } }
      );

      return wishlists.map((w) => ({
        id: w.id,
        name: w.name,
        type: w.type,
        eventName: w.event?.name,
      }));
    }),

  // Fetch metadata via bookmarklet token (public)
  fetchMetadataByToken: publicProcedure
    .input(z.object({ token: z.string().max(64), url: z.string().url().max(2000) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      if (!user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Invalid bookmarklet token' });
      }

      const metadata = await fetchOpenGraphMetadata(input.url);
      return { success: true, data: metadata };
    }),

  // Create item via bookmarklet token (public)
  createByToken: publicProcedure
    .input(
      z.object({
        token: z.string().max(64),
        wishlistId: z.string(),
        name: z.string().min(1).max(200),
        notes: z.string().max(2000).optional(),
        url: z.string().url().max(2000).optional().or(z.literal('')),
        price: z.number().min(0).max(1000000).optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
        quantity: z.number().int().min(1).max(100).optional(),
        thumbnailUrl: thumbnailUrlSchema.optional().or(z.literal('')),
        size: z.string().max(100).optional(),
        color: z.string().max(100).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate token and get user
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      if (!user) {
        throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Invalid bookmarklet token' });
      }

      // Find wishlist and verify ownership
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Verify user owns this wishlist
      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only add items to your own wishlists',
        });
      }

      // Create the item
      const item = new Item(wishlist, input.name);
      if (input.notes) item.notes = input.notes;
      if (input.url) item.url = input.url;
      if (input.price) item.price = input.price;
      if (input.priority) item.priority = input.priority as ItemPriority;
      if (input.quantity) item.quantity = input.quantity;
      if (input.thumbnailUrl) item.thumbnailUrl = input.thumbnailUrl;
      if (input.size) item.size = input.size;
      if (input.color) item.color = input.color;

      await ctx.em.persistAndFlush(item);
      return {
        success: true,
        item: {
          id: item.id,
          name: item.name,
          wishlistId: wishlist.id,
          wishlistName: wishlist.name,
        },
      };
    }),

  uploadItemImage: protectedProcedure
    .input(
      z.object({
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      // Convert base64 to buffer
      const base64Data = input.imageData.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload image (will be resized/optimized by uploadImage)
      const result = await uploadImage(buffer, 'item', input.filename);

      return {
        url: result.url,
      };
    }),

  uploadItemImageByToken: publicProcedure
    .input(
      z.object({
        token: z.string(),
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate token
      const user = await ctx.em.findOne(User, {
        bookmarkletToken: input.token,
      });

      if (!user) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid bookmarklet token',
        });
      }

      // Check if token is expired (90 days)
      if (user.bookmarkletTokenCreatedAt) {
        const expiryDate = new Date(user.bookmarkletTokenCreatedAt);
        expiryDate.setDate(expiryDate.getDate() + 90);
        if (expiryDate < new Date()) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Bookmarklet token has expired',
          });
        }
      }

      // Convert base64 to buffer
      const base64Data = input.imageData.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload image
      const result = await uploadImage(buffer, 'item', input.filename);

      return {
        url: result.url,
      };
    }),
});
