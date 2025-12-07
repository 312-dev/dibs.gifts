import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from '../init';
import { Item, ItemPriority, ItemType } from '../../../entities/item/Item.entity';
import { Wishlist, WishlistType, WishlistVisibility, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { WishlistFollower } from '../../../entities/wishlist/WishlistFollower.entity';
import { WishlistCollaborator } from '../../../entities/wishlist/WishlistCollaborator.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { User } from '../../../entities/user/User.entity';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { AuditLog, AuditAction } from '../../../entities/admin/AuditLog.entity';
import { SupportCode } from '../../../entities/admin/SupportCode.entity';
import { TRPCError } from '@trpc/server';
import { fetchOpenGraphMetadata } from '../../utils/opengraph-client';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { uploadImage } from '../../storage';
import { NotificationService } from '../../services/notification.service';
import { canManageWishlistItems } from './wishlistCollaborator';
import { isWishlistRecipient } from './wishlistRecipient';
import { randomUUID } from 'crypto';
import { getActiveSupportSessionForGroup } from '../middleware/admin';
import { SupportPermission } from '@/shared/types/support-permission';
import { Event, EventListMode } from '../../../entities/event/Event.entity';
import { addEffectiveDisplayFields } from '../../services/user-display.service';

/** Bookmarklet token expiry in days */
const BOOKMARKLET_TOKEN_EXPIRY_DAYS = 90;

/**
 * Validates a bookmarklet token and checks if it has expired.
 * Throws TRPCError if token is invalid or expired.
 *
 * @param user - The user found by the bookmarklet token (or null if not found)
 * @throws TRPCError with UNAUTHORIZED code if token is invalid or expired
 */
function validateBookmarkletToken(user: User | null): asserts user is User {
  if (!user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Invalid bookmarklet token' });
  }

  // If bookmarkletTokenCreatedAt is null, treat as expired for security
  if (!user.bookmarkletTokenCreatedAt) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Bookmarklet token has expired. Please regenerate your bookmarklet.',
    });
  }

  const expiryDate = new Date(user.bookmarkletTokenCreatedAt);
  expiryDate.setDate(expiryDate.getDate() + BOOKMARKLET_TOKEN_EXPIRY_DAYS);
  if (expiryDate < new Date()) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Bookmarklet token has expired',
    });
  }
}

/**
 * Check if an item's associated event date has passed.
 * For birthday wishlists, checks the owner's last birthday.
 * For event wishlists, checks the event's start date.
 * Returns true if the event has passed (dibs can be deleted without warning).
 */
async function hasEventDatePassed(
  item: Item & { wishlist: Wishlist & { owner: User; event?: Event | null } }
): Promise<boolean> {
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  // Check if wishlist is linked to an event
  if (item.wishlist.event?.startDate) {
    const eventDate = new Date(item.wishlist.event.startDate);
    eventDate.setUTCHours(0, 0, 0, 0);
    return todayUTC.getTime() > eventDate.getTime();
  }

  // Check if this is a birthday wishlist
  if (item.wishlist.type === WishlistType.BIRTHDAY && item.wishlist.owner.birthDate) {
    const birthDate = new Date(item.wishlist.owner.birthDate);
    const birthMonth = birthDate.getUTCMonth();
    const birthDay = birthDate.getUTCDate();

    // Calculate this year's birthday
    const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));

    // Calculate days since this year's birthday
    const daysSinceBirthday = Math.floor(
      (todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24)
    );

    // If birthday hasn't happened yet this year, check last year's birthday
    if (daysSinceBirthday < 0) {
      // Birthday is upcoming, so last year's birthday has definitely passed
      return true;
    }

    // Birthday has passed this year
    return daysSinceBirthday > 0;
  }

  return false;
}

// Schema for thumbnail URLs - allows both full URLs and relative paths (for local uploads)
const thumbnailUrlSchema = z
  .string()
  .max(8000)
  .refine(
    (val) => val === '' || val.startsWith('/uploads/') || z.string().url().safeParse(val).success,
    { message: 'Must be a valid URL or local upload path' }
  );

export const itemRouter = router({
  /**
   * Expand a shortened URL (a.co, bit.ly, etc.) by following redirects.
   * Returns the expanded URL if it was shortened, or the original URL otherwise.
   * This is done in a separate endpoint so the frontend can show the expanded URL
   * before fetching OpenGraph metadata.
   */
  expandUrl: protectedProcedure
    .input(z.object({ url: z.string().url() }))
    .query(async ({ input }) => {
      const { expandShortenedUrl, isShortenerUrl } = await import('../../utils/opengraph-client');

      if (!isShortenerUrl(input.url)) {
        return {
          expanded: false,
          url: input.url,
        };
      }

      const expandedUrl = await expandShortenedUrl(input.url);
      return {
        expanded: expandedUrl !== input.url,
        url: expandedUrl,
      };
    }),

  /**
   * Expand a shortened URL via bookmarklet token (public).
   */
  expandUrlByToken: publicProcedure
    .input(z.object({ token: z.string().max(64), url: z.string().url().max(2000) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      validateBookmarkletToken(user);

      const { expandShortenedUrl, isShortenerUrl } = await import('../../utils/opengraph-client');

      if (!isShortenerUrl(input.url)) {
        return {
          expanded: false,
          url: input.url,
        };
      }

      const expandedUrl = await expandShortenedUrl(input.url);
      return {
        expanded: expandedUrl !== input.url,
        url: expandedUrl,
      };
    }),

  fetchMetadata: protectedProcedure
    .input(z.object({ url: z.string().url() }))
    .query(async ({ input }) => {
      const metadata = await fetchOpenGraphMetadata(input.url);
      return {
        success: true,
        data: metadata,
      };
    }),

  listByWishlist: publicProcedure
    .input(z.object({ wishlistId: z.string(), shareToken: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session?.user?.id;

      // First, get the wishlist to check ownership and visibility
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Get viewer if authenticated
      const viewer = ctx.user?.email ? await ctx.em.findOne(User, { email: ctx.user.email }) : null;
      const isOwner = viewer?.id === wishlist.owner.id;

      // Check if viewer is a collaborator on this wishlist
      let isCollaborator = false;
      if (viewer && !isOwner) {
        const collaborator = await ctx.em.findOne(WishlistCollaborator, {
          wishlist: { id: input.wishlistId },
          user: { id: viewer.id },
        });
        isCollaborator = !!collaborator;
      }

      // Visibility check for unauthenticated users and non-owners/non-collaborators
      if (!isOwner && !isCollaborator) {
        const eventGroupId = wishlist.event?.group?.id;
        let viewerMembershipInEventGroup: GroupMembership | null = null;
        let viewerSharesGroup = false;

        // Check viewer's group memberships if authenticated
        if (viewer) {
          // Check if viewer is in the event's group
          if (eventGroupId) {
            viewerMembershipInEventGroup = await ctx.em.findOne(GroupMembership, {
              user: viewer,
              group: { id: eventGroupId },
            });
          }

          // Check if viewer shares any group with owner (for ALL_MY_GROUPS, MUTUAL_GROUP_MEMBERS, and deprecated GROUPS_AND_LINK)
          if (wishlist.visibility === WishlistVisibility.ALL_MY_GROUPS ||
              wishlist.visibility === WishlistVisibility.MUTUAL_GROUP_MEMBERS ||
              wishlist.visibility === WishlistVisibility.GROUPS_AND_LINK) {
            const ownerMemberships = await ctx.em.find(GroupMembership, { user: wishlist.owner }, { populate: ['group'] });
            if (ownerMemberships.length > 0) {
              const ownerGroupIds = ownerMemberships.map(m => m.group.id);
              const viewerInSharedGroup = await ctx.em.findOne(GroupMembership, {
                user: viewer,
                group: { id: { $in: ownerGroupIds } },
              });
              viewerSharesGroup = !!viewerInSharedGroup;
            }
          }
        }

        // Check for support session
        const supportSession = eventGroupId
          ? await getActiveSupportSessionForGroup(ctx, eventGroupId)
          : null;
        const hasValidSupportSession = supportSession?.permissions.includes(SupportPermission.VIEW_WISHLISTS) ||
          supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS);

        // Apply visibility rules
        if (hasValidSupportSession) {
          // Support session grants access
        } else if (wishlist.visibility === WishlistVisibility.PRIVATE) {
          // For event wishlists, allow group members
          if (wishlist.type === WishlistType.EVENT && eventGroupId && viewer) {
            if (!viewerMembershipInEventGroup) {
              throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have access to this wishlist' });
            }
          } else {
            throw new TRPCError({ code: 'FORBIDDEN', message: 'This wishlist is private' });
          }
        } else if (wishlist.visibility === WishlistVisibility.ALL_MY_GROUPS) {
          if (!viewerSharesGroup) {
            throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have access to this wishlist' });
          }
        } else if (wishlist.visibility === WishlistVisibility.MUTUAL_GROUP_MEMBERS) {
          // Allow only if viewer shares a group with the owner (no link-based access)
          if (!viewerSharesGroup) {
            throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have access to this wishlist' });
          }
        } else if (wishlist.visibility === WishlistVisibility.GROUPS_AND_LINK) {
          // DEPRECATED: Treat the same as MUTUAL_GROUP_MEMBERS (no link-based access)
          if (!viewerSharesGroup) {
            throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have access to this wishlist' });
          }
        }
        // PUBLIC visibility allows anyone to view - no check needed
      }

      // Fetch all items for this wishlist
      const allItems = await ctx.em.find(
        Item,
        { wishlist: { id: input.wishlistId } },
        {
          populate: ['wishlist', 'wishlist.event', 'wishlist.event.group', 'addedByUser', 'dibs', 'dibs.user'],
          orderBy: { priority: 'ASC', sortOrder: 'ASC' },
        }
      );

      // Check if this is a SINGLE_SHARED_LIST event and viewer is a recipient
      // Recipients are users who cannot see dib activity OR gift ideas (they're receiving gifts)
      // This check must happen BEFORE filtering so gift ideas can be excluded
      let isRecipient = false;
      if (viewer && wishlist.type === WishlistType.EVENT && wishlist.event) {
        const event = await ctx.em.findOne(Event, { id: wishlist.event.id });
        if (event?.listMode === EventListMode.SINGLE_SHARED_LIST) {
          isRecipient = await isWishlistRecipient(ctx.em, wishlist.id, viewer.id);
        }
      }

      // Filter items based on type, visibility, and draft rules:
      // - Owner: sees ITEM type including drafts (never sees GIFT_IDEA)
      // - Recipient: sees ONLY items they added themselves (no dibs, no gift ideas, no items from others)
      // - Non-owner/non-recipient: sees ITEM type (excluding drafts) + GIFT_IDEA where:
      //   - visibleToGroup is true OR
      //   - addedByUser is current user (creator always sees their own ideas)
      const items = allItems.filter((item) => {
        // Recipients only see items they added themselves
        // This ensures they don't see what others are planning to get them
        if (isRecipient) {
          // Only show items the recipient added (addedByUser matches current user)
          // Note: older items without addedByUser are hidden from recipients
          return item.addedByUser?.id === currentUserId;
        }

        if (item.type === ItemType.ITEM) {
          // Owner sees all items including drafts
          if (isOwner) {
            return true;
          }
          // Non-owner cannot see drafts
          if (item.isDraft) {
            return false;
          }
          return true; // Regular published items visible to everyone
        }

        // Gift ideas: owner NEVER sees them
        if (isOwner) {
          return false;
        }

        // Gift idea visibility for non-owners/non-recipients:
        // - Visible if visibleToGroup is true
        // - Always visible to creator
        return item.visibleToGroup || item.addedByUser?.id === currentUserId;
      });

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
      const isPublicWishlist = wishlist.visibility === WishlistVisibility.PUBLIC;

      const itemsWithDisplay = items.map((item) => {
        // PRIVACY: Owners should NOT see any dib information on their own items
        // This prevents any "tell" that would reveal if/who dibbed their items
        // PRIVACY: PUBLIC wishlists should NOT expose dibber identities to anyone
        // to maintain anonymity for public wishlist interactions
        // PRIVACY: Recipients of SINGLE_SHARED_LIST events should NOT see dibs
        // (they are the people receiving gifts and shouldn't see who is getting what)
        const dibsWithDisplay = (isOwner || isPublicWishlist || isRecipient)
          ? [] // Return empty array - owners, recipients, and public wishlist viewers don't see dibs
          : item.dibs.getItems().map((dib) => {
              const membership = membershipMap ? (membershipMap.get(dib.user.id) ?? null) : null;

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
                contributionAmount: dib.contributionAmount,
                isContributionLocked: dib.isContributionLocked,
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
                ...(membershipMap && addEffectiveDisplayFields('user', dib.user, membership)),
              };
            });

        // Determine if this is the current user's own gift idea
        const isOwnIdea = item.type === ItemType.GIFT_IDEA && item.addedByUser?.id === currentUserId;

        // Get effective display for addedByUser if present
        const addedByUserMembership = (item.addedByUser && membershipMap)
          ? (membershipMap.get(item.addedByUser.id) ?? null)
          : null;

        return {
          ...item,
          ...(item.addedByUser && membershipMap && addEffectiveDisplayFields('addedByUser', item.addedByUser, addedByUserMembership)),
          dibs: dibsWithDisplay,
          isOwnIdea,
        };
      });

      return {
        items: itemsWithDisplay,
        isRecipient,
      };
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
        // Gift idea specific fields
        type: z.enum(['ITEM', 'GIFT_IDEA']).optional(),
        visibleToGroup: z.boolean().optional(),
        allowGroupDibs: z.boolean().optional(),
        // Draft support
        isDraft: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      const isGiftIdea = input.type === 'GIFT_IDEA';
      const isOwner = wishlist.owner.id === currentUserId;

      // Check if this is a SINGLE_SHARED_LIST event where recipients can add their own items
      let isSingleSharedList = false;
      let isRecipientAddingItem = false;
      if (wishlist.type === WishlistType.EVENT && wishlist.event) {
        const event = await ctx.em.findOne(Event, { id: wishlist.event.id });
        if (event?.listMode === EventListMode.SINGLE_SHARED_LIST) {
          isSingleSharedList = true;
          // Check if the current user is a recipient of this wishlist
          isRecipientAddingItem = await isWishlistRecipient(ctx.em, wishlist.id, currentUserId || '');
        }
      }

      if (isGiftIdea) {
        // Gift ideas: cannot add to own wishlist
        if (isOwner) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You cannot add gift suggestions to your own wishlist',
          });
        }

        // Recipients cannot add gift ideas (they're receiving gifts, not suggesting them)
        if (isRecipientAddingItem) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Recipients cannot add gift suggestions',
          });
        }

        // Check if wishlist allows offlist ideas
        if (wishlist.settings.allowOfflistIdeas === false) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'This wishlist does not accept gift suggestions',
          });
        }
      } else {
        // Regular items: owner, collaborator, recipient (for shared lists), or support session can add
        if (isRecipientAddingItem) {
          // Recipients of SINGLE_SHARED_LIST can add their own items
          // No further authorization check needed
        } else {
          const wishlistGroupId = wishlist.event?.group?.id;
          const supportSession = wishlistGroupId
            ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
            : null;
          const canManage = await canManageWishlistItems(
            ctx.em,
            wishlist.id,
            currentUserId || '',
            supportSession
          );
          if (!canManage) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: 'Only the wishlist owner or collaborators can add items',
            });
          }
        }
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

      // Track who added the item - needed for SINGLE_SHARED_LIST events and gift ideas
      // This allows recipients to see only items they added themselves
      if (isGiftIdea || isSingleSharedList) {
        const currentUser = await ctx.em.findOne(User, { id: currentUserId });
        if (currentUser) {
          item.addedByUser = currentUser;
        }
      }

      // Gift idea specific fields
      if (isGiftIdea) {
        item.type = ItemType.GIFT_IDEA;
        item.visibleToGroup = input.visibleToGroup ?? true;
        item.allowGroupDibs = input.allowGroupDibs ?? false;
      }

      // Draft support - only for regular items (not gift ideas)
      if (input.isDraft && !isGiftIdea) {
        item.isDraft = true;
      }

      ctx.em.persist(item);

      // Auto-create dib for gift ideas
      if (isGiftIdea) {
        const currentUser = await ctx.em.findOne(User, { id: currentUserId });
        if (currentUser) {
          const group = wishlist.event?.group;

          if (item.allowGroupDibs) {
            // Create GROUP_INITIATOR dib for chip-in mode
            const dib = new Dib(currentUser, DibType.GROUP_INITIATOR, 1, item);
            dib.groupDibId = randomUUID();
            if (group) dib.group = group;
            // Contribution amount will be dynamically calculated based on participant count
            ctx.em.persist(dib);
          } else {
            // Create INDIVIDUAL dib (auto-dib by suggestor)
            const dib = new Dib(currentUser, DibType.INDIVIDUAL, item.quantity, item);
            if (group) dib.group = group;
            ctx.em.persist(dib);
          }
        }
      }

      await ctx.em.flush();

      // TODO: Notify group members about new visible gift idea (not owner, not for private ideas)
      // This should use NotificationService to notify group members who can see the gift idea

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
        // Gift idea specific fields
        visibleToGroup: z.boolean().optional(),
        allowGroupDibs: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner', 'wishlist.event.group', 'addedByUser'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      const isGiftIdea = item.type === ItemType.GIFT_IDEA;

      // Get the group ID from the wishlist's event (if any) to check for support session
      const wishlistGroupId = item.wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      if (isGiftIdea) {
        // Gift ideas: only creator can edit (support sessions don't override this)
        if (item.addedByUser?.id !== currentUserId) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the creator can edit this gift idea',
          });
        }
      } else {
        // Regular items: owner, collaborator, or support session with EDIT_ITEMS can update
        const canManage = await canManageWishlistItems(
          ctx.em,
          item.wishlist.id,
          currentUserId || '',
          supportSession
        );
        if (!canManage) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the wishlist owner or collaborators can edit items',
          });
        }
      }

      // Optimistic locking: check version if provided
      if (input.expectedVersion !== undefined && item.version !== input.expectedVersion) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'This item was modified by someone else. Please refresh and try again.',
        });
      }

      // Capture original values for change tracking (before any modifications)
      const originalValues = {
        name: item.name,
        price: item.price ? Number(item.price) : null,
        url: item.url || null,
        notes: item.notes || null,
        size: item.size || null,
        color: item.color || null,
        quantity: item.quantity,
      };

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

      // Gift idea specific fields (only for gift ideas)
      if (isGiftIdea) {
        if (input.visibleToGroup !== undefined) item.visibleToGroup = input.visibleToGroup;
        if (input.allowGroupDibs !== undefined) item.allowGroupDibs = input.allowGroupDibs;
      }

      // Increment version for optimistic locking
      item.version = (item.version || 1) + 1;

      await ctx.em.flush();

      // Handle price change for group dibs (auto-adjust contributions)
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
        }
      }

      // Build changes array for notification to dibbers
      const changes: Array<{ field: string; oldValue: string; newValue: string }> = [];

      if (input.name !== undefined && input.name !== originalValues.name) {
        changes.push({ field: 'Name', oldValue: originalValues.name, newValue: input.name });
      }
      if (input.price !== undefined) {
        const oldPrice = originalValues.price ? `$${originalValues.price.toFixed(2)}` : 'Not set';
        const newPriceDisplay = input.price ? `$${input.price.toFixed(2)}` : 'Removed';
        if (oldPrice !== newPriceDisplay) {
          changes.push({ field: 'Price', oldValue: oldPrice, newValue: newPriceDisplay });
        }
      }
      if (input.url !== undefined && (input.url || null) !== originalValues.url) {
        changes.push({ field: 'Link', oldValue: originalValues.url ? '(had link)' : 'None', newValue: input.url ? '(updated)' : 'Removed' });
      }
      if (input.notes !== undefined && (input.notes || null) !== originalValues.notes) {
        changes.push({ field: 'Notes', oldValue: originalValues.notes ? '(had notes)' : 'None', newValue: input.notes ? '(updated)' : 'Removed' });
      }
      if (input.size !== undefined && (input.size || null) !== originalValues.size) {
        changes.push({ field: 'Size', oldValue: originalValues.size || 'None', newValue: input.size || 'Removed' });
      }
      if (input.color !== undefined && (input.color || null) !== originalValues.color) {
        changes.push({ field: 'Color', oldValue: originalValues.color || 'None', newValue: input.color || 'Removed' });
      }
      // Only notify on quantity decrease (quantity increase is good for dibbers)
      if (input.quantity !== undefined && input.quantity < originalValues.quantity) {
        changes.push({ field: 'Quantity', oldValue: String(originalValues.quantity), newValue: String(input.quantity) });
      }

      // Notify all dibbers about item changes (if any sensitive changes were made)
      if (changes.length > 0) {
        const allDibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });
        const dibberIds = [...new Set(
          allDibs.map((d) => d.user.id).filter((id) => id !== currentUserId)
        )];

        if (dibberIds.length > 0) {
          const owner = await ctx.em.findOne(User, { id: currentUserId });
          await NotificationService.notifyItemEdited(
            ctx.em,
            dibberIds,
            owner?.displayName || 'Wishlist owner',
            item.name,
            changes,
            item.wishlist.id,
            item.id,
            currentUserId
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
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner', 'wishlist.event.group', 'addedByUser'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      const isGiftIdea = item.type === ItemType.GIFT_IDEA;

      // Get support session for authorization check
      const wishlistGroupId = item.wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      // Check if support session has EDIT_ITEMS permission
      const hasSupportEditPermission = supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS) ?? false;

      if (isGiftIdea) {
        // Gift ideas: creator OR support session with EDIT_ITEMS can delete
        if (item.addedByUser?.id !== currentUserId && !hasSupportEditPermission) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the creator can delete this gift idea',
          });
        }
      } else {
        // Regular items: owner, collaborator, or support session with EDIT_ITEMS can delete
        const canManage = await canManageWishlistItems(
          ctx.em,
          item.wishlist.id,
          currentUserId || '',
          supportSession
        );
        if (!canManage) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the wishlist owner or collaborators can delete items',
          });
        }
      }

      // Check if the event/birthday date has passed - if so, allow deletion without warnings
      const eventPassed = await hasEventDatePassed(item);

      // Check if item has any dibs
      const dibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });

      if (dibs.length > 0 && !eventPassed) {
        // Check if any dib has been marked as purchased - this blocks deletion entirely
        const hasPurchasedDib = dibs.some((d) => d.purchased || d.participantPurchased);
        const dibberNames = dibs.map((d) => d.user.displayName);

        if (hasPurchasedDib) {
          return {
            canDelete: false,
            requiresConfirmation: false,
            isPurchased: true,
            isGiftIdea,
            dibberNames,
            message: isGiftIdea
              ? `This gift idea has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`
              : `This item has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          };
        }

        // Not purchased yet - allow deletion with confirmation
        return {
          canDelete: false,
          requiresConfirmation: true,
          isPurchased: false,
          isGiftIdea,
          dibberNames,
          message: isGiftIdea
            ? `This gift idea has been dibbed by ${dibberNames.join(', ')}. Please contact them before deleting.`
            : `This item has been dibbed by ${dibberNames.join(', ')}. Please contact them before deleting.`,
        };
      }

      return {
        canDelete: true,
        requiresConfirmation: false,
        isPurchased: false,
        isGiftIdea,
        dibberNames: [],
        message: null,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string(), confirmedContact: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner', 'wishlist.event.group', 'addedByUser'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      const isGiftIdea = item.type === ItemType.GIFT_IDEA;

      // Get support session for authorization check
      const wishlistGroupId = item.wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      // Check if support session has EDIT_ITEMS permission
      const hasSupportEditPermission = supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS) ?? false;

      if (isGiftIdea) {
        // Gift ideas: creator OR support session with EDIT_ITEMS can delete
        if (item.addedByUser?.id !== currentUserId && !hasSupportEditPermission) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the creator can delete this gift idea',
          });
        }
      } else {
        // Regular items: owner, collaborator, or support session with EDIT_ITEMS can delete
        const canManage = await canManageWishlistItems(
          ctx.em,
          item.wishlist.id,
          currentUserId || '',
          supportSession
        );
        if (!canManage) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the wishlist owner or collaborators can delete items',
          });
        }
      }

      // Check if the event/birthday date has passed - if so, allow deletion without warnings
      const eventPassed = await hasEventDatePassed(item);

      // Check if item has any dibs
      const dibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });

      // Only enforce dib checks if event has not passed
      if (dibs.length > 0 && !eventPassed) {
        // Check if any dib has been marked as purchased - block deletion entirely
        const hasPurchasedDib = dibs.some((d) => d.purchased || d.participantPurchased);
        const dibberNames = dibs.map((d) => d.user.displayName);

        if (hasPurchasedDib) {
          const entityName = isGiftIdea ? 'gift idea' : 'item';
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `This ${entityName} has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          });
        }

        // Not purchased - require confirmation before deletion
        if (!input.confirmedContact) {
          const entityName = isGiftIdea ? 'gift idea' : 'item';
          throw new TRPCError({
            code: 'PRECONDITION_FAILED',
            message: `This ${entityName} has been dibbed by ${dibberNames.join(', ')}. Please confirm you have contacted them before deleting.`,
          });
        }
      }

      // Remove all related notifications before deleting the item
      await NotificationService.removeAllItemNotifications(ctx.em, item.id);

      // Create audit log if deletion is via support session
      if (supportSession) {
        const actor = await ctx.em.findOne(User, { id: currentUserId });
        if (actor) {
          const supportCode = await ctx.em.findOne(SupportCode, { id: supportSession.supportCodeId });
          const auditLog = new AuditLog(
            actor,
            AuditAction.ITEM_DELETED,
            'item',
            item.id,
            {
              itemName: item.name,
              wishlistId: item.wishlist.id,
              wishlistName: item.wishlist.name,
              groupId: wishlistGroupId,
              ownerId: item.wishlist.owner.id,
              hadDibs: dibs.length > 0,
              confirmedContact: input.confirmedContact ?? false,
            }
          );
          auditLog.targetLabel = item.name;
          auditLog.affectedUser = item.wishlist.owner;
          if (supportCode) {
            auditLog.supportCode = supportCode;
          }
          ctx.em.persist(auditLog);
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
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event.group'] }
      );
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

      // Get support session for authorization check
      const wishlistGroupId = wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      // Authorization: owner, collaborator, or support session with EDIT_ITEMS can reorder items
      const canManage = await canManageWishlistItems(
        ctx.em,
        wishlist.id,
        ctx.session.user?.id || '',
        supportSession
      );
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
  // Returns both own wishlists and wishlists they can add gift ideas to
  // For SINGLE_SHARED_LIST events, non-recipients can add items like owners
  listWishlistsByToken: publicProcedure
    .input(z.object({ token: z.string().max(64) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      validateBookmarkletToken(user);

      // Import Event entity for querying
      const { Event, EventListMode } = await import('../../../entities/event/Event.entity');
      const { WishlistRecipient } = await import('../../../entities/wishlist/WishlistRecipient.entity');

      // Run independent queries in parallel for better performance
      const [ownWishlists, memberships] = await Promise.all([
        // Get user's own wishlists (for adding regular items) - exclude archived
        ctx.em.find(Wishlist, { owner: user, status: WishlistStatus.ACTIVE }, { populate: ['event'], orderBy: { name: 'ASC' } }),
        // Get groups the user is a member of
        ctx.em.find(GroupMembership, { user }, { populate: ['group'] }),
      ]);

      const ownWishlistResults = ownWishlists.map((w) => ({
        id: w.id,
        name: w.name,
        type: w.type,
        eventName: w.event?.name,
        isOwn: true as const,
        ownerName: null as string | null,
        allowsGiftIdeas: false, // Not relevant for own wishlists
        isSharedEventList: false,
      }));

      // Track wishlists that should be treated as "own" (user can add regular items)
      const sharedListWishlists: Array<{
        id: string;
        name: string;
        type: typeof ownWishlistResults[0]['type'];
        eventName: string | undefined;
        isOwn: true;
        ownerName: string | null;
        allowsGiftIdeas: false;
        isSharedEventList: true;
      }> = [];

      const groupIds = memberships.map((m) => m.group.id);
      const giftIdeaWishlists: Array<{
        id: string;
        name: string;
        type: typeof ownWishlistResults[0]['type'];
        eventName: string | undefined;
        isOwn: false;
        ownerName: string | null;
        allowsGiftIdeas: boolean;
      }> = [];

      if (groupIds.length > 0) {
        // Get all active events from user's groups
        const events = await ctx.em.find(
          Event,
          { group: { id: { $in: groupIds } }, isActive: true }
        );

        const eventIds = events.map((e) => e.id);

        if (eventIds.length > 0) {
          // Get all wishlists from these events (excluding user's own and archived)
          const wishlists = await ctx.em.find(
            Wishlist,
            {
              event: { id: { $in: eventIds } },
              owner: { id: { $ne: user.id } },
              status: WishlistStatus.ACTIVE,
            },
            { populate: ['owner', 'event'] }
          );

          // Create a map of eventId -> event for quick lookup
          const eventMap = new Map(events.map((e) => [e.id, e]));

          for (const wishlist of wishlists) {
            const event = eventMap.get(wishlist.event!.id);

            // Check if this is a SINGLE_SHARED_LIST event
            if (event?.listMode === EventListMode.SINGLE_SHARED_LIST) {
              // For shared lists, check if user is a recipient
              const isRecipient = await ctx.em.findOne(WishlistRecipient, {
                wishlist: { id: wishlist.id },
                user: { id: user.id },
              });

              if (!isRecipient) {
                // Non-recipients can add items like owners - treat as own wishlist
                sharedListWishlists.push({
                  id: wishlist.id,
                  name: wishlist.name,
                  type: wishlist.type,
                  eventName: wishlist.event?.name,
                  isOwn: true as const,
                  ownerName: null,
                  allowsGiftIdeas: false as const,
                  isSharedEventList: true as const,
                });
                continue;
              }
              // Recipients of shared lists don't see them in bookmarklet at all
              // (they add items through the main UI where they see only their own items)
              continue;
            }

            // For regular events, only include wishlists that allow offlist ideas
            if (wishlist.settings.allowOfflistIdeas === false) continue;

            giftIdeaWishlists.push({
              id: wishlist.id,
              name: wishlist.name,
              type: wishlist.type,
              eventName: wishlist.event?.name,
              isOwn: false as const,
              ownerName: wishlist.owner.displayName,
              allowsGiftIdeas: true,
            });
          }
        }
      }

      // Get followed wishlists that allow offlist ideas (not user's own)
      const followedWishlists: Array<{
        id: string;
        name: string;
        type: typeof ownWishlistResults[0]['type'];
        eventName: string | undefined;
        isOwn: false;
        ownerName: string | null;
        allowsGiftIdeas: boolean;
      }> = [];

      // Query active follows (unfollowedAt is null)
      const follows = await ctx.em.find(
        WishlistFollower,
        { user, unfollowedAt: null },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event'] }
      );

      for (const follow of follows) {
        const wishlist = follow.wishlist;
        // Skip user's own wishlists (shouldn't happen, but be safe)
        if (wishlist.owner.id === user.id) continue;
        // Skip archived wishlists
        if (wishlist.status === WishlistStatus.ARCHIVED) continue;
        // Only include wishlists that allow offlist ideas
        if (wishlist.settings.allowOfflistIdeas === false) continue;
        // Skip wishlists already in giftIdeaWishlists (to avoid duplicates)
        if (giftIdeaWishlists.some((w) => w.id === wishlist.id)) continue;
        // Skip wishlists already in sharedListWishlists (to avoid duplicates)
        if (sharedListWishlists.some((w) => w.id === wishlist.id)) continue;

        followedWishlists.push({
          id: wishlist.id,
          name: wishlist.name,
          type: wishlist.type,
          eventName: wishlist.event?.name,
          isOwn: false as const,
          ownerName: wishlist.owner.displayName,
          allowsGiftIdeas: true,
        });
      }

      return {
        // Include shared event lists in "own" wishlists since non-recipients can add regular items
        ownWishlists: [...ownWishlistResults, ...sharedListWishlists],
        giftIdeaWishlists,
        followedWishlists,
      };
    }),

  // Fetch metadata via bookmarklet token (public)
  fetchMetadataByToken: publicProcedure
    .input(z.object({ token: z.string().max(64), url: z.string().url().max(2000) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      validateBookmarkletToken(user);

      const metadata = await fetchOpenGraphMetadata(input.url);
      return { success: true, data: metadata };
    }),

  // Create item via bookmarklet token (public)
  // Supports both regular items (own wishlists and shared event lists) and gift ideas (others' wishlists)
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
        // Gift idea specific fields
        type: z.enum(['ITEM', 'GIFT_IDEA']).optional(),
        visibleToGroup: z.boolean().optional(),
        allowGroupDibs: z.boolean().optional(),
        // Draft support
        isDraft: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Validate token and get user
      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      validateBookmarkletToken(user);

      // Find wishlist
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      const isOwn = wishlist.owner.id === user.id;
      const isGiftIdea = input.type === 'GIFT_IDEA';

      // Check if this is a SINGLE_SHARED_LIST event where non-recipients can add regular items
      let canAddAsNonOwner = false;
      if (!isOwn && wishlist.event) {
        const { Event, EventListMode } = await import('../../../entities/event/Event.entity');
        const { WishlistRecipient } = await import('../../../entities/wishlist/WishlistRecipient.entity');

        const event = await ctx.em.findOne(Event, { id: wishlist.event.id });
        if (event?.listMode === EventListMode.SINGLE_SHARED_LIST) {
          // Check if user is a recipient (recipients can only add through main UI)
          const isRecipient = await ctx.em.findOne(WishlistRecipient, {
            wishlist: { id: wishlist.id },
            user: { id: user.id },
          });
          // Non-recipients can add regular items to shared event lists
          canAddAsNonOwner = !isRecipient;
        }
      }

      if (isGiftIdea) {
        // Gift ideas: cannot add to own wishlist or shared event lists
        if (isOwn || canAddAsNonOwner) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You cannot add gift suggestions to your own wishlist',
          });
        }

        // Check if wishlist allows offlist ideas
        if (wishlist.settings.allowOfflistIdeas === false) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'This wishlist does not accept gift suggestions',
          });
        }
      } else {
        // Regular items: must be own wishlist OR non-recipient of shared event list
        if (!isOwn && !canAddAsNonOwner) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You can only add items to your own wishlists',
          });
        }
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

      // Gift idea specific fields
      if (isGiftIdea) {
        item.type = ItemType.GIFT_IDEA;
        item.visibleToGroup = input.visibleToGroup ?? true;
        item.allowGroupDibs = input.allowGroupDibs ?? false;
        item.addedByUser = user;
      } else if (canAddAsNonOwner) {
        // For shared event lists, track who added the item (for visibility filtering)
        item.addedByUser = user;
      }

      // Draft support - only for regular items (not gift ideas)
      if (input.isDraft && !isGiftIdea) {
        item.isDraft = true;
      }

      ctx.em.persist(item);

      // Auto-create dib for gift ideas
      if (isGiftIdea) {
        const group = wishlist.event?.group;

        if (item.allowGroupDibs) {
          // Create GROUP_INITIATOR dib for chip-in mode
          const dib = new Dib(user, DibType.GROUP_INITIATOR, 1, item);
          dib.groupDibId = randomUUID();
          if (group) dib.group = group;
          // Contribution amount will be dynamically calculated based on participant count
          ctx.em.persist(dib);
        } else {
          // Create INDIVIDUAL dib (auto-dib by suggestor)
          const dib = new Dib(user, DibType.INDIVIDUAL, item.quantity, item);
          if (group) dib.group = group;
          ctx.em.persist(dib);
        }
      }

      await ctx.em.flush();

      return {
        success: true,
        item: {
          id: item.id,
          name: item.name,
          wishlistId: wishlist.id,
          wishlistName: wishlist.name,
          type: item.type,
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
      validateBookmarkletToken(user);

      // Convert base64 to buffer
      const base64Data = input.imageData.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload image
      const result = await uploadImage(buffer, 'item', input.filename);

      return {
        url: result.url,
      };
    }),

  /**
   * Publish a draft item - makes it visible to others and updates createdAt
   * to the publish time (for accurate "listed for X minutes" calculations)
   */
  publish: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner', 'wishlist.event.group'] }
      );

      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Only draft items can be published
      if (!item.isDraft) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This item is already published',
        });
      }

      // Only wishlist owner can publish drafts (and only regular items can be drafts)
      const wishlistGroupId = item.wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;
      const canManage = await canManageWishlistItems(
        ctx.em,
        item.wishlist.id,
        currentUserId || '',
        supportSession
      );

      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the wishlist owner or collaborators can publish items',
        });
      }

      // Publish the item and reset createdAt to now
      item.isDraft = false;
      item.createdAt = new Date(); // Reset createdAt so the 30-minute rule starts from publish time

      await ctx.em.flush();

      return item;
    }),

  /**
   * Get all draft items across all wishlists for the current user
   * Used for the drafts page and dashboard "Unpublished items" quick link
   * Returns full item data needed by WishlistItemCard
   */
  getDrafts: protectedProcedure
    .query(async ({ ctx }) => {
      const currentUserId = ctx.session.user?.id;

      // Get all wishlists owned by the current user
      const wishlists = await ctx.em.find(
        Wishlist,
        { owner: { id: currentUserId } },
        { populate: ['event'] }
      );

      if (wishlists.length === 0) {
        return [];
      }

      // Get all draft items from these wishlists
      const draftItems = await ctx.em.find(
        Item,
        {
          wishlist: { id: { $in: wishlists.map((w) => w.id) } },
          isDraft: true,
        },
        {
          populate: ['wishlist', 'wishlist.event'],
          orderBy: { createdAt: 'DESC' },
        }
      );

      return draftItems.map((item) => ({
        // Full item data for WishlistItemCard
        id: item.id,
        name: item.name,
        notes: item.notes ?? null,
        url: item.url ?? null,
        price: item.price?.toString() ?? null,
        quantity: item.quantity,
        priority: item.priority as 'HIGH' | 'MEDIUM' | 'LOW',
        sortOrder: item.sortOrder,
        thumbnailUrl: item.thumbnailUrl ?? null,
        size: item.size ?? null,
        color: item.color ?? null,
        colorHex: item.colorHex ?? null,
        createdAt: item.createdAt,
        isDraft: true as const,
        // Draft items have no dibs
        dibs: [] as Array<{
          id: string;
          type: 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT';
          quantity: number;
          purchased: boolean;
          userId: string;
          groupId: string | null;
        }>,
        hasDibs: false as const,
        totalClaimed: 0,
        // Wishlist info for grouping
        wishlistId: item.wishlist.id,
        wishlistName: item.wishlist.event?.name || item.wishlist.name,
      }));
    }),

  /**
   * Check if an item should show an edit warning.
   *
   * PRIVACY: This endpoint intentionally does NOT reveal whether the item has
   * been dibbed. Instead, we use a heuristic that triggers immediately if there
   * are active dibs, but the response is always just a boolean.
   *
   * - Items with active dibs: warn immediately (but don't reveal why)
   * - Items without dibs: warn after 30 minutes (standard grace period)
   * - The result is always just { showWarning: boolean } to avoid any tell
   */
  checkEditWarning: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner', 'dibs'] }
      );

      if (!item) throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });

      // Only applies to owners editing their own items
      if (item.wishlist.owner.id !== currentUserId) {
        return { showWarning: false };
      }

      // Draft items never show the warning
      if (item.isDraft) {
        return { showWarning: false };
      }

      // Calculate how long the item has been listed (in minutes)
      const now = new Date();
      const listedMs = now.getTime() - item.createdAt.getTime();
      const listedMinutes = Math.floor(listedMs / (1000 * 60));

      // Check if there are any active dibs (used for threshold, but NOT exposed)
      const hasActiveDibs = item.dibs.getItems().length > 0;

      // Use different thresholds to trigger warning earlier when there are dibs
      // This protects dibbers without revealing that dibs exist
      // - If dibbed: warn immediately (someone has committed)
      // - If not dibbed: warn after 30 minutes (standard grace period)
      const showWarning = hasActiveDibs || listedMinutes >= 30;

      // PRIVACY: Only return the boolean, never reveal dib status or timing details
      return { showWarning };
    }),

  /**
   * Publish a draft item (set isDraft to false)
   * Only the wishlist owner can publish their draft items
   */
  publishDraft: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const currentUserId = ctx.session.user?.id;
      const item = await ctx.em.findOne(
        Item,
        { id: input.id },
        { populate: ['wishlist.owner'] }
      );

      if (!item) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Item not found' });
      }

      // Only the wishlist owner can publish drafts
      if (item.wishlist.owner.id !== currentUserId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the wishlist owner can publish items' });
      }

      if (!item.isDraft) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item is already published' });
      }

      item.isDraft = false;
      await ctx.em.flush();

      return { success: true };
    }),
});
