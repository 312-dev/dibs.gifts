import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Notification, NotificationType } from '../../../entities/notification/Notification.entity';
import { SentNotification } from '../../../entities/notification/SentNotification.entity';
import { User } from '../../../entities/user/User.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Event } from '../../../entities/event/Event.entity';
import { Wishlist, WishlistType } from '../../../entities/wishlist/Wishlist.entity';
import { Item, ItemType } from '../../../entities/item/Item.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { TRPCError } from '@trpc/server';

/**
 * Truncate text to a maximum length, appending "..." if truncated
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export const notificationRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(NotificationType).optional(),
        unreadOnly: z.boolean().optional(),
        limit: z.number().min(1).max(100).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const filters: Record<string, unknown> = { user };
      if (input?.type) filters.type = input.type;
      if (input?.unreadOnly) filters.isRead = false;

      const limit = input?.limit ?? 50;
      const offset = input?.offset ?? 0;

      const [notifications, total] = await Promise.all([
        ctx.em.find(Notification, filters, {
          orderBy: { createdAt: 'DESC' },
          limit,
          offset,
        }),
        ctx.em.count(Notification, filters),
      ]);

      return {
        items: notifications,
        total,
        hasMore: offset + notifications.length < total,
      };
    }),

  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const count = await ctx.em.count(Notification, { user, isRead: false });
    return { count };
  }),

  getRecentActivity: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Get counts by type for the "There's been" section
    const notifications = await ctx.em.find(
      Notification,
      { user, isRead: false },
      { orderBy: { createdAt: 'DESC' } }
    );

    // Group by type in single pass instead of 4 separate filter calls
    const grouped = {
      groupInvites: [] as Notification[],
      wishlistItems: [] as Notification[],
      dibsClaimed: [] as Notification[],
      newMembers: [] as Notification[],
      publicWishlistBuzz: [] as Notification[],
    };

    for (const n of notifications) {
      switch (n.type) {
        case NotificationType.GROUP_INVITE:
          grouped.groupInvites.push(n);
          break;
        case NotificationType.OFFLIST_IDEA_ADDED:
          grouped.wishlistItems.push(n);
          break;
        case NotificationType.ITEM_CLAIMED:
          grouped.dibsClaimed.push(n);
          break;
        case NotificationType.NEW_MEMBER_JOINED:
          grouped.newMembers.push(n);
          break;
        case NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED:
        case NotificationType.PUBLIC_WISHLIST_FOLLOWED:
          grouped.publicWishlistBuzz.push(n);
          break;
      }
    }

    return {
      totalUnread: notifications.length,
      groupInvites: {
        count: grouped.groupInvites.length,
        items: grouped.groupInvites.slice(0, 5),
      },
      wishlistItems: {
        count: grouped.wishlistItems.length,
        items: grouped.wishlistItems.slice(0, 5),
      },
      dibsClaimed: {
        count: grouped.dibsClaimed.length,
        items: grouped.dibsClaimed.slice(0, 5),
      },
      newMembers: {
        count: grouped.newMembers.length,
        items: grouped.newMembers.slice(0, 5),
      },
      publicWishlistBuzz: {
        count: grouped.publicWishlistBuzz.length,
        items: grouped.publicWishlistBuzz.slice(0, 5),
      },
      recentActivity: notifications.slice(0, 8),
    };
  }),

  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const notification = await ctx.em.findOne(Notification, { id: input.id, user });
      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' });

      notification.isRead = true;
      notification.readAt = new Date();

      await ctx.em.persistAndFlush(notification);
      return notification;
    }),

  markManyAsRead: protectedProcedure
    .input(z.object({ ids: z.array(z.string()) }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      if (input.ids.length === 0) {
        return { success: true, count: 0 };
      }

      const notifications = await ctx.em.find(Notification, {
        id: { $in: input.ids },
        user,
        isRead: false,
      });

      const now = new Date();
      for (const notification of notifications) {
        notification.isRead = true;
        notification.readAt = now;
      }

      await ctx.em.flush();
      return { success: true, count: notifications.length };
    }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const notifications = await ctx.em.find(Notification, { user, isRead: false });

    for (const notification of notifications) {
      notification.isRead = true;
      notification.readAt = new Date();
    }

    await ctx.em.flush();
    return { success: true, count: notifications.length };
  }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const notification = await ctx.em.findOne(Notification, { id: input.id, user });
      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' });

      await ctx.em.removeAndFlush(notification);
      return { success: true };
    }),

  clearAll: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const notifications = await ctx.em.find(Notification, { user });
    const count = notifications.length;

    for (const notification of notifications) {
      ctx.em.remove(notification);
    }

    await ctx.em.flush();
    return { success: true, count };
  }),

  /**
   * Get user's own activity - outbound notifications and group buzz
   * This shows:
   * 1. Actions the current user performed that others were notified about (outbound)
   * 2. Recent activity from groups the user is in (cross-group buzz - dibs, comments, gift ideas, items added)
   */
  getMyActivity: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const limit = input?.limit ?? 20;
      const offset = input?.offset ?? 0;

      // Get activity window (last 30 days)
      const activityWindow = new Date();
      activityWindow.setDate(activityWindow.getDate() - 30);

      type CombinedActivity = {
        id: string;
        type: string;
        title?: string;
        message?: string;
        priority: string;
        recipientCount?: number;
        metadata?: Record<string, unknown>;
        createdAt: Date;
        source: 'outbound' | 'inbound' | 'group_activity';
        actorName?: string;
        actorAvatarUrl?: string;
        action?: string;
        target?: string;
      };

      const allActivities: CombinedActivity[] = [];

      // 1. Get outbound notifications (sent by user)
      const sentNotifications = await ctx.em.find(
        SentNotification,
        {
          actor: user,
          createdAt: { $gte: activityWindow }
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 100, // Get more for combined sorting
        }
      );

      for (const n of sentNotifications) {
        allActivities.push({
          id: `sent-${n.id}`,
          type: n.type,
          title: n.title,
          message: n.message,
          priority: n.priority,
          recipientCount: n.recipientCount,
          metadata: n.metadata,
          createdAt: n.createdAt,
          source: 'outbound',
        });
      }

      // 2. Get group activity (cross-group buzz)
      // Get all groups the user is a member of
      const memberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });

      if (memberships.length > 0) {
        const groupIds = memberships.map((m) => m.group.id);

        // Get all events for user's groups
        const events = await ctx.em.find(Event, { group: { $in: groupIds } });
        const eventIds = events.map((e) => e.id);

        if (eventIds.length > 0) {
          // Get wishlists for these events
          const wishlists = await ctx.em.find(
            Wishlist,
            { event: { $in: eventIds }, type: WishlistType.EVENT },
            { populate: ['owner', 'event', 'event.group'] }
          );
          const wishlistIds = wishlists.map((w) => w.id);

          if (wishlistIds.length > 0) {
            // Get recent dibs
            const recentDibs = await ctx.em.find(
              Dib,
              {
                item: { wishlist: { $in: wishlistIds } },
                createdAt: { $gte: activityWindow },
              },
              {
                orderBy: { createdAt: 'DESC' },
                limit: 50,
                populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'item.wishlist.event', 'item.wishlist.event.group', 'user'],
              }
            );

            for (const dib of recentDibs) {
              if (!dib.item || !dib.item.wishlist.event) continue;

              allActivities.push({
                id: `dib-${dib.id}`,
                type: 'GROUP_ACTIVITY_DIB',
                priority: 'LOW',
                createdAt: dib.createdAt,
                source: 'group_activity',
                actorName: dib.user.displayName || 'Someone',
                actorAvatarUrl: dib.user.customAvatarUrl || dib.user.generatedAvatarUrl || undefined,
                action: 'dibbed',
                target: truncateText(dib.item.name, 52),
                metadata: {
                  groupName: dib.item.wishlist.event.group.name,
                  groupId: dib.item.wishlist.event.group.id,
                  wishlistId: dib.item.wishlist.id,
                  wishlistOwnerName: dib.item.wishlist.owner.displayName || 'Someone',
                  wishlistName: dib.item.wishlist.name,
                  itemId: dib.item.id,
                },
              });
            }

            // Get recent items added
            const recentItems = await ctx.em.find(
              Item,
              {
                wishlist: { $in: wishlistIds },
                createdAt: { $gte: activityWindow },
              },
              {
                orderBy: { createdAt: 'DESC' },
                limit: 50,
                populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'addedByUser'],
              }
            );

            for (const item of recentItems) {
              if (!item.wishlist.event) continue;
              const isOwnItem = !item.addedByUser || item.addedByUser.id === item.wishlist.owner.id;
              if (!isOwnItem) continue; // Only show items owners added

              const priorityVerb = item.priority === 'HIGH' ? 'really wants' :
                                   item.priority === 'LOW' ? 'would like' :
                                   'would love';

              allActivities.push({
                id: `item-${item.id}`,
                type: 'GROUP_ACTIVITY_ITEM_ADDED',
                priority: item.priority,
                createdAt: item.createdAt,
                source: 'group_activity',
                actorName: item.wishlist.owner.displayName || 'Someone',
                actorAvatarUrl: item.wishlist.owner.customAvatarUrl || item.wishlist.owner.generatedAvatarUrl || undefined,
                action: priorityVerb,
                target: `${truncateText(item.name, 52)} to their wishlist`,
                metadata: {
                  groupName: item.wishlist.event.group.name,
                  groupId: item.wishlist.event.group.id,
                  wishlistId: item.wishlist.id,
                  wishlistOwnerName: item.wishlist.owner.displayName || 'Someone',
                  wishlistName: item.wishlist.name,
                  itemId: item.id,
                },
              });
            }

            // Get recent comments
            const groups = memberships.map((m) => m.group);
            const recentComments = await ctx.em.find(
              Comment,
              {
                group: { $in: groups },
                createdAt: { $gte: activityWindow },
              },
              {
                orderBy: { createdAt: 'DESC' },
                limit: 50,
                populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'user', 'group'],
              }
            );

            for (const comment of recentComments) {
              allActivities.push({
                id: `comment-${comment.id}`,
                type: 'GROUP_ACTIVITY_COMMENT',
                priority: 'LOW',
                createdAt: comment.createdAt,
                source: 'group_activity',
                actorName: comment.user.displayName || 'Someone',
                actorAvatarUrl: comment.user.customAvatarUrl || comment.user.generatedAvatarUrl || undefined,
                action: 'chatted about',
                target: truncateText(comment.item.name, 52),
                metadata: {
                  groupName: comment.group.name,
                  groupId: comment.group.id,
                  wishlistId: comment.item.wishlist.id,
                  wishlistOwnerName: comment.item.wishlist.owner.displayName || 'Someone',
                  wishlistName: comment.item.wishlist.name,
                  itemId: comment.item.id,
                  visibleToOwner: comment.visibleToOwner,
                },
              });
            }

            // Get recent gift ideas
            const recentGiftIdeas = await ctx.em.find(
              Item,
              {
                wishlist: { id: { $in: wishlistIds } },
                type: ItemType.GIFT_IDEA,
                visibleToGroup: true,
                createdAt: { $gte: activityWindow },
              },
              {
                orderBy: { createdAt: 'DESC' },
                limit: 50,
                populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'addedByUser', 'dibs', 'dibs.user'],
              }
            );

            for (const idea of recentGiftIdeas) {
              if (!idea.wishlist.event || !idea.addedByUser) continue;

              const creatorHasDibbed = idea.dibs.getItems().some(dib => dib.user.id === idea.addedByUser?.id);
              const activityType = idea.allowGroupDibs ? 'GROUP_ACTIVITY_GIFT_IDEA_CHIP_IN' : 'GROUP_ACTIVITY_GIFT_IDEA';
              const action = idea.allowGroupDibs
                ? 'is starting a group gift of'
                : creatorHasDibbed
                  ? 'is going offlist with'
                  : 'suggested';

              allActivities.push({
                id: `gift-idea-${idea.id}`,
                type: activityType,
                priority: 'MEDIUM',
                createdAt: idea.createdAt,
                source: 'group_activity',
                actorName: idea.addedByUser.displayName || 'Someone',
                actorAvatarUrl: idea.addedByUser.customAvatarUrl || idea.addedByUser.generatedAvatarUrl || undefined,
                action,
                target: truncateText(idea.name, 52),
                metadata: {
                  groupName: idea.wishlist.event.group.name,
                  groupId: idea.wishlist.event.group.id,
                  wishlistId: idea.wishlist.id,
                  wishlistOwnerName: idea.wishlist.owner.displayName || 'Someone',
                  wishlistName: idea.wishlist.name,
                  itemId: idea.id,
                  allowGroupDibs: idea.allowGroupDibs,
                },
              });
            }
          }
        }
      }

      // Sort all activities by date (most recent first)
      allActivities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      // Apply pagination
      const paginatedActivities = allActivities.slice(offset, offset + limit);
      const total = allActivities.length;

      return {
        items: paginatedActivities.map((a) => ({
          id: a.id,
          type: a.type,
          title: a.title,
          message: a.message,
          priority: a.priority,
          recipientCount: a.recipientCount,
          metadata: a.metadata,
          createdAt: a.createdAt,
          source: a.source,
          actorName: a.actorName,
          actorAvatarUrl: a.actorAvatarUrl,
          action: a.action,
          target: a.target,
        })),
        total,
        hasMore: offset + paginatedActivities.length < total,
      };
    }),

  /**
   * Get recent activity across all of user's groups for the carousel
   * Prioritizes unique users, up to 5 activities
   */
  getCrossGroupActivity: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(10).optional().default(5),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const limit = input?.limit ?? 5;

      // Get all groups the user is a member of
      const memberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });

      if (memberships.length === 0) {
        return { activities: [] };
      }

      const groupIds = memberships.map((m) => m.group.id);

      // Get all events for user's groups
      const events = await ctx.em.find(Event, { group: { $in: groupIds } });
      const eventIds = events.map((e) => e.id);

      if (eventIds.length === 0) {
        return { activities: [] };
      }

      // Get all wishlists for these events
      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { $in: eventIds }, type: WishlistType.EVENT },
        { populate: ['owner', 'event', 'event.group'] }
      );
      const wishlistIds = wishlists.map((w) => w.id);

      if (wishlistIds.length === 0) {
        return { activities: [] };
      }

      // Get time window for activity (last 7 days for carousel)
      const activityWindow = new Date();
      activityWindow.setDate(activityWindow.getDate() - 7);

      type RawActivity = {
        id: string;
        type: 'dib' | 'comment' | 'item_added' | 'gift_idea' | 'gift_idea_chip_in';
        action: string;
        target: string;
        createdAt: Date;
        actor: {
          id: string;
          displayName: string | null;
          avatarUrl: string | null;
        };
        groupName: string;
        groupId: string;
        wishlistId: string;
        wishlistOwnerName: string;
        wishlistName: string;
        itemId: string;
        priority?: string;
      };

      const rawActivities: RawActivity[] = [];

      // Get recent dibs (excluding requesting user's own items and own dibs)
      const recentDibs = await ctx.em.find(
        Dib,
        {
          item: { wishlist: { $in: wishlistIds } },
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 30,
          populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'item.wishlist.event', 'item.wishlist.event.group', 'user'],
        }
      );

      for (const dib of recentDibs) {
        if (!dib.item || !dib.item.wishlist.event) continue;
        // Skip own dibs and dibs on own items
        if (dib.user.id === user.id) continue;
        if (dib.item.wishlist.owner.id === user.id) continue;

        rawActivities.push({
          id: `dib-${dib.id}`,
          type: 'dib',
          action: 'dibbed',
          target: truncateText(dib.item.name, 52),
          createdAt: dib.createdAt,
          actor: {
            id: dib.user.id,
            displayName: dib.user.displayName,
            avatarUrl: dib.user.customAvatarUrl || dib.user.generatedAvatarUrl || null,
          },
          groupName: dib.item.wishlist.event.group.name,
          groupId: dib.item.wishlist.event.group.id,
          wishlistId: dib.item.wishlist.id,
          wishlistOwnerName: dib.item.wishlist.owner.displayName || 'Someone',
          wishlistName: dib.item.wishlist.name,
          itemId: dib.item.id,
        });
      }

      // Get recent items added by others to their wishlists
      const recentItems = await ctx.em.find(
        Item,
        {
          wishlist: { $in: wishlistIds },
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 30,
          populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'addedByUser'],
        }
      );

      for (const item of recentItems) {
        if (!item.wishlist.event) continue;
        const isOwnItem = !item.addedByUser || item.addedByUser.id === item.wishlist.owner.id;
        // Skip items from own wishlist
        if (item.wishlist.owner.id === user.id) continue;
        // Skip suggestions (only show items owners added to their own lists)
        if (!isOwnItem) continue;

        // Priority-based verbiage (single source of truth)
        const priorityVerb = item.priority === 'HIGH' ? 'really wants' :
                             item.priority === 'LOW' ? 'would like' :
                             'would love'; // MEDIUM or default

        rawActivities.push({
          id: `item-${item.id}`,
          type: 'item_added',
          action: priorityVerb,
          target: `${truncateText(item.name, 52)} to their wishlist`,
          createdAt: item.createdAt,
          actor: {
            id: item.wishlist.owner.id,
            displayName: item.wishlist.owner.displayName,
            avatarUrl: item.wishlist.owner.customAvatarUrl || item.wishlist.owner.generatedAvatarUrl || null,
          },
          groupName: item.wishlist.event.group.name,
          groupId: item.wishlist.event.group.id,
          wishlistId: item.wishlist.id,
          wishlistOwnerName: item.wishlist.owner.displayName || 'Someone',
          wishlistName: item.wishlist.name,
          itemId: item.id,
          priority: item.priority,
        });
      }

      // Get recent comments (not on own items, only visible ones)
      const groups = memberships.map((m) => m.group);
      const recentComments = await ctx.em.find(
        Comment,
        {
          group: { $in: groups },
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 30,
          populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'user', 'group'],
        }
      );

      for (const comment of recentComments) {
        // Skip own comments
        if (comment.user.id === user.id) continue;
        // Skip comments on own items unless visible to owner
        if (comment.item.wishlist.owner.id === user.id && !comment.visibleToOwner) continue;

        rawActivities.push({
          id: `comment-${comment.id}`,
          type: 'comment',
          action: 'chatted about',
          target: truncateText(comment.item.name, 52),
          createdAt: comment.createdAt,
          actor: {
            id: comment.user.id,
            displayName: comment.user.displayName,
            avatarUrl: comment.user.customAvatarUrl || comment.user.generatedAvatarUrl || null,
          },
          groupName: comment.group.name,
          groupId: comment.group.id,
          wishlistId: comment.item.wishlist.id,
          wishlistOwnerName: comment.item.wishlist.owner.displayName || 'Someone',
          wishlistName: comment.item.wishlist.name,
          itemId: comment.item.id,
        });
      }

      // Get recent gift ideas (visible to group, not own ideas, not for own wishlist)
      // Gift ideas are now Items with type = GIFT_IDEA
      const recentGiftIdeas = await ctx.em.find(
        Item,
        {
          wishlist: { id: { $in: wishlistIds } },
          type: ItemType.GIFT_IDEA,
          visibleToGroup: true,
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 30,
          populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'addedByUser', 'dibs', 'dibs.user'],
        }
      );

      for (const idea of recentGiftIdeas) {
        if (!idea.wishlist.event) continue;
        // Skip own gift ideas
        if (!idea.addedByUser || idea.addedByUser.id === user.id) continue;
        // Skip gift ideas for own wishlist (owner should never see)
        if (idea.wishlist.owner.id === user.id) continue;

        // Check if creator has dibbed this idea
        const creatorHasDibbed = idea.dibs.getItems().some(dib => dib.user.id === idea.addedByUser?.id);

        // Use different activity type for chip-in enabled ideas
        const activityType = idea.allowGroupDibs ? 'gift_idea_chip_in' : 'gift_idea';
        // Different message format for each type
        const action = idea.allowGroupDibs
          ? 'is starting a group gift of'  // "Help out X with Y for Z" handled in frontend
          : creatorHasDibbed
            ? 'is going offlist with'
            : 'suggested';

        rawActivities.push({
          id: `gift-idea-${idea.id}`,
          type: activityType,
          action,
          target: truncateText(idea.name, 52),
          createdAt: idea.createdAt,
          actor: {
            id: idea.addedByUser.id,
            displayName: idea.addedByUser.displayName,
            avatarUrl: idea.addedByUser.customAvatarUrl || idea.addedByUser.generatedAvatarUrl || null,
          },
          groupName: idea.wishlist.event.group.name,
          groupId: idea.wishlist.event.group.id,
          wishlistId: idea.wishlist.id,
          wishlistOwnerName: idea.wishlist.owner.displayName || 'Someone',
          wishlistName: idea.wishlist.name,
          itemId: idea.id,
        });
      }

      // Sort by date (most recent first)
      rawActivities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      // Prioritize unique users: collect up to `limit` activities with unique actors first
      const result: RawActivity[] = [];
      const seenActorIds = new Set<string>();

      // First pass: get unique actors
      for (const activity of rawActivities) {
        if (result.length >= limit) break;
        if (!seenActorIds.has(activity.actor.id)) {
          seenActorIds.add(activity.actor.id);
          result.push(activity);
        }
      }

      // Second pass: if we don't have enough unique actors, fill with more recent activities
      if (result.length < limit) {
        for (const activity of rawActivities) {
          if (result.length >= limit) break;
          if (!result.some((r) => r.id === activity.id)) {
            result.push(activity);
          }
        }
      }

      // Re-sort by date after prioritization
      result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      return {
        activities: result.map((a) => ({
          id: a.id,
          type: a.type,
          action: a.action,
          target: a.target,
          createdAt: a.createdAt.toISOString(),
          actor: a.actor,
          groupName: a.groupName,
          groupId: a.groupId,
          wishlistId: a.wishlistId,
          wishlistOwnerName: a.wishlistOwnerName,
          wishlistName: a.wishlistName,
          itemId: a.itemId,
          priority: a.priority,
        })),
      };
    }),
});
