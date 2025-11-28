import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Comment } from '../../../entities/comment/Comment.entity';
import { CommentRead } from '../../../entities/comment_read/CommentRead.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Wishlist } from '../../../entities/wishlist/Wishlist.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { TRPCError } from '@trpc/server';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { NotificationService } from '../../services/notification.service';

export const commentRouter = router({
  // Get comment previews for multiple items (most recent comment + count)
  getPreviewsForItems: protectedProcedure
    .input(z.object({ itemIds: z.array(z.string()), groupId: z.string(), wishlistOwnerId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const result: Record<string, {
        count: number;
        latestComment: {
          id: string;
          content: string;
          createdAt: Date;
          userEffectiveDisplayName: string;
          userEffectiveAvatarUrl: string | null;
          visibleToOwner: boolean;
        } | null;
      }> = {};

      // Initialize all items with empty data
      for (const itemId of input.itemIds) {
        result[itemId] = { count: 0, latestComment: null };
      }

      // Check if current user is the wishlist owner
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });

      // Security: Verify user is a member of the group before returning comments
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { email: ctx.user.email },
        group: { id: input.groupId },
      });

      if (!membership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You must be a member of this group to view comments',
        });
      }
      const isWishlistOwner = input.wishlistOwnerId && currentUser?.id === input.wishlistOwnerId;

      // Fetch all comments for these items in this group
      const comments = await ctx.em.find(
        Comment,
        {
          item: { id: { $in: input.itemIds } },
          group: { id: input.groupId },
        },
        { populate: ['user', 'item', 'group'], orderBy: { createdAt: 'DESC' } }
      );

      // Filter comments based on visibility
      const filteredComments = comments.filter((comment) => {
        if (!isWishlistOwner) return true; // Non-owners see all
        // Owner sees: their own comments OR comments marked visible to owner
        const isOwnComment = comment.user.email === ctx.user.email;
        return isOwnComment || comment.visibleToOwner;
      });

      // Group comments by item and get the latest + count
      const commentsByItem = new Map<string, typeof filteredComments>();
      for (const comment of filteredComments) {
        const itemId = comment.item.id;
        if (!commentsByItem.has(itemId)) {
          commentsByItem.set(itemId, []);
        }
        commentsByItem.get(itemId)!.push(comment);
      }

      // Batch-load memberships for all comment authors to avoid N+1
      const authorUserIds = new Set<string>();
      for (const itemComments of commentsByItem.values()) {
        if (itemComments[0]) {
          authorUserIds.add(itemComments[0].user.id);
        }
      }

      const authorMemberships = authorUserIds.size > 0
        ? await ctx.em.find(GroupMembership, {
            user: { id: { $in: [...authorUserIds] } },
            group: { id: input.groupId },
          })
        : [];
      const membershipMap = new Map(authorMemberships.map((m) => [m.user.id, m]));

      // Process each item's comments
      for (const [itemId, itemComments] of commentsByItem) {
        const count = itemComments.length;
        const latestComment = itemComments[0]; // Already sorted DESC

        if (latestComment) {
          // Get membership from pre-loaded map
          const membership = membershipMap.get(latestComment.user.id) || null;
          const userDisplay = getEffectiveUserDisplay(latestComment.user, membership);

          result[itemId] = {
            count,
            latestComment: {
              id: latestComment.id,
              content: latestComment.content,
              createdAt: latestComment.createdAt,
              userEffectiveDisplayName: userDisplay.effectiveDisplayName,
              userEffectiveAvatarUrl: userDisplay.effectiveAvatarUrl,
              visibleToOwner: latestComment.visibleToOwner,
            },
          };
        }
      }

      return result;
    }),

  listByItem: protectedProcedure
    .input(z.object({ itemId: z.string(), groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Get the item and its wishlist to check ownership
      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist', 'wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const isWishlistOwner = item.wishlist.owner?.email === ctx.user.email;

      // Fetch all comments for this item (we'll filter based on visibility)
      const comments = await ctx.em.find(
        Comment,
        {
          item: { id: input.itemId },
          group: { id: input.groupId },
          parentComment: null, // Only top-level comments
        },
        { populate: ['user', 'item', 'group', 'parentComment', 'parentComment.user', 'replies', 'replies.user', 'replies.replyToUser'], orderBy: { createdAt: 'ASC' } }
      );

      // Filter comments based on visibility rules:
      // - Owner sees: their own comments + comments marked visibleToOwner
      // - Non-owner sees: all comments (the secret coordination ones)
      const filteredComments = comments.filter((comment) => {
        if (!isWishlistOwner) {
          // Non-owners see everything
          return true;
        }
        // Owner sees: their own comments OR comments marked visible to owner
        const isOwnComment = comment.user.email === ctx.user.email;
        return isOwnComment || comment.visibleToOwner;
      });

      // Batch-load all GroupMemberships upfront to avoid N+1 queries
      const userIds = new Set<string>();
      for (const comment of filteredComments) {
        userIds.add(comment.user.id);
        for (const reply of comment.replies.getItems()) {
          userIds.add(reply.user.id);
          if (reply.replyToUser) {
            userIds.add(reply.replyToUser.id);
          }
        }
      }

      // Single batch query for all memberships
      const memberships = userIds.size > 0
        ? await ctx.em.find(GroupMembership, {
            user: { id: { $in: [...userIds] } },
            group: { id: input.groupId },
          })
        : [];
      const membershipMap = new Map(memberships.map((m) => [m.user.id, m]));

      // Add effective display names for comment authors (per-group identity protection)
      const commentsWithDisplay = filteredComments.map((comment) => {
        // Get membership from pre-loaded map
        const membership = membershipMap.get(comment.user.id) || null;
        const userDisplay = getEffectiveUserDisplay(comment.user, membership);

        // Process replies (no async needed anymore)
        const repliesWithDisplay = comment.replies
          .getItems()
          .filter((reply) => {
            if (!isWishlistOwner) return true;
            const isOwnReply = reply.user.email === ctx.user.email;
            return isOwnReply || reply.visibleToOwner;
          })
          .map((reply) => {
            const replyMembership = membershipMap.get(reply.user.id) || null;
            const replyUserDisplay = getEffectiveUserDisplay(reply.user, replyMembership);

            // Get the display name for who this reply is directed at (if any)
            let replyToDisplayName: string | null = null;
            if (reply.replyToUser) {
              const replyToMembership = membershipMap.get(reply.replyToUser.id) || null;
              const replyToDisplay = getEffectiveUserDisplay(reply.replyToUser, replyToMembership);
              replyToDisplayName = replyToDisplay.effectiveDisplayName;
            }

            return {
              id: reply.id,
              content: reply.content,
              createdAt: reply.createdAt,
              updatedAt: reply.updatedAt,
              visibleToOwner: reply.visibleToOwner,
              userEffectiveDisplayName: replyUserDisplay.effectiveDisplayName,
              userEffectiveAvatarUrl: replyUserDisplay.effectiveAvatarUrl,
              isOwnComment: reply.user.email === ctx.user.email,
              isEdited: reply.updatedAt.getTime() > reply.createdAt.getTime() + 1000,
              replyToDisplayName,
            };
          });

        return {
          id: comment.id,
          content: comment.content,
          createdAt: comment.createdAt,
          updatedAt: comment.updatedAt,
          visibleToOwner: comment.visibleToOwner,
          userEffectiveDisplayName: userDisplay.effectiveDisplayName,
          userEffectiveAvatarUrl: userDisplay.effectiveAvatarUrl,
          isOwnComment: comment.user.email === ctx.user.email,
          isEdited: comment.updatedAt.getTime() > comment.createdAt.getTime() + 1000,
          isFromOwner: item.wishlist.owner?.email === comment.user.email,
          replies: repliesWithDisplay,
        };
      });

      return { comments: commentsWithDisplay, isWishlistOwner };
    }),

  create: protectedProcedure
    .input(
      z.object({
        itemId: z.string(),
        groupId: z.string(),
        content: z.string().min(1).max(2000),
        visibleToOwner: z.boolean().optional().default(false),
        parentCommentId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist', 'wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if this is a reply
      let parentComment: Comment | undefined;
      let replyToUser: User | undefined;
      let shouldBeVisibleToOwner = input.visibleToOwner;

      if (input.parentCommentId) {
        const parent = await ctx.em.findOne(Comment, { id: input.parentCommentId }, { populate: ['user', 'parentComment', 'parentComment.user'] });
        if (!parent) throw new TRPCError({ code: 'NOT_FOUND', message: 'Parent comment not found' });

        // Flatten nested replies: if replying to a reply, use its parent as the parent
        // but track who we're replying to for the @mention display
        if (parent.parentComment) {
          // This is a reply to a reply - flatten it
          parentComment = parent.parentComment;
          replyToUser = parent.user; // Track who we're replying to
        } else {
          // This is a reply to a top-level comment
          parentComment = parent;
          // Only set replyToUser if replying to someone else's comment (not your own)
          if (parent.user.email !== ctx.user.email) {
            replyToUser = parent.user;
          }
        }

        // If replying to the owner's comment, automatically make it visible to owner
        if (parent.user.email === item.wishlist.owner?.email) {
          shouldBeVisibleToOwner = true;
        }
        // If parent is visible to owner, reply should also be visible
        if (parent.visibleToOwner) {
          shouldBeVisibleToOwner = true;
        }
      }

      // If the commenter IS the owner, always make it visible (owners' comments are always public)
      if (item.wishlist.owner?.email === ctx.user.email) {
        shouldBeVisibleToOwner = true;
      }

      const comment = new Comment(item, user, group, input.content, shouldBeVisibleToOwner, parentComment, replyToUser);
      await ctx.em.persistAndFlush(comment);

      // Send notifications to relevant users
      // Collect user IDs to notify (excluding the commenter)
      const userIdsToNotify = new Set<string>();

      // 1. If this is a reply, notify the user being replied to
      if (replyToUser && replyToUser.id !== user.id) {
        userIdsToNotify.add(replyToUser.id);
      }

      // 2. If replying to a top-level comment, notify the parent comment author
      if (parentComment && parentComment.user.id !== user.id && parentComment.user.id !== replyToUser?.id) {
        userIdsToNotify.add(parentComment.user.id);
      }

      // 3. Notify users who have dibbed the item (they're coordinating on this gift)
      const dibs = await ctx.em.find(Dib, { item: { id: input.itemId } }, { populate: ['user'] });
      for (const dib of dibs) {
        if (dib.user.id !== user.id) {
          userIdsToNotify.add(dib.user.id);
        }
      }

      // 4. Notify other users who have commented on this item (they're part of the conversation)
      const otherComments = await ctx.em.find(
        Comment,
        { item: { id: input.itemId }, group: { id: input.groupId }, user: { $ne: user } },
        { populate: ['user'] }
      );
      for (const otherComment of otherComments) {
        if (otherComment.user.id !== user.id) {
          userIdsToNotify.add(otherComment.user.id);
        }
      }

      // Get the commenter's display name for the notification
      const membership = await ctx.em.findOne(GroupMembership, { user, group });
      const userDisplay = getEffectiveUserDisplay(user, membership);

      // Send notifications (fire and forget - don't block the response)
      if (userIdsToNotify.size > 0) {
        // Get wishlist owner's display name for context
        const wishlistOwner = item.wishlist.owner;
        const ownerMembership = wishlistOwner
          ? await ctx.em.findOne(GroupMembership, { user: wishlistOwner, group })
          : null;
        const ownerDisplay = wishlistOwner
          ? getEffectiveUserDisplay(wishlistOwner, ownerMembership)
          : null;

        NotificationService.notifyItemComment(
          ctx.em,
          Array.from(userIdsToNotify),
          userDisplay.effectiveDisplayName,
          item.name,
          input.content,
          item.id,
          group.id,
          user.id,
          item.wishlist.id,
          ownerDisplay?.effectiveDisplayName,
          comment.id
        ).catch((err) => console.error('Failed to send comment notifications:', err));
      }

      return comment;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        content: z.string().min(1).max(2000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.em.findOne(Comment, { id: input.id }, { populate: ['user'] });
      if (!comment) throw new TRPCError({ code: 'NOT_FOUND', message: 'Comment not found' });

      // Only the comment author can edit
      if (comment.user.email !== ctx.user.email) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only edit your own comments',
        });
      }

      comment.content = input.content;
      comment.updatedAt = new Date();
      await ctx.em.flush();
      return comment;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const comment = await ctx.em.findOne(Comment, { id: input.id }, { populate: ['user'] });
      if (!comment) throw new TRPCError({ code: 'NOT_FOUND', message: 'Comment not found' });

      // Only the comment author can delete
      if (comment.user.email !== ctx.user.email) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You can only delete your own comments',
        });
      }

      await ctx.em.removeAndFlush(comment);
      return { success: true };
    }),

  // Mark comments as read for an item in a group
  markAsRead: protectedProcedure
    .input(z.object({ itemId: z.string(), groupId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Try to find existing read record
      let commentRead = await ctx.em.findOne(CommentRead, {
        item: { id: input.itemId },
        user: { id: user.id },
        group: { id: input.groupId },
      });

      if (commentRead) {
        // Update existing record
        commentRead.lastReadAt = new Date();
      } else {
        // Create new record
        commentRead = new CommentRead(item, user, group);
        ctx.em.persist(commentRead);
      }

      await ctx.em.flush();
      return { success: true, lastReadAt: commentRead.lastReadAt };
    }),

  // Get unread counts for multiple items in a group
  getUnreadCounts: protectedProcedure
    .input(z.object({ itemIds: z.array(z.string()), groupId: z.string(), wishlistOwnerId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const result: Record<string, number> = {};

      // Initialize all items with 0 unread
      for (const itemId of input.itemIds) {
        result[itemId] = 0;
      }

      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!currentUser) return result;

      const isWishlistOwner = input.wishlistOwnerId && currentUser.id === input.wishlistOwnerId;

      // Get all comment read records for this user in this group
      const readRecords = await ctx.em.find(CommentRead, {
        item: { id: { $in: input.itemIds } },
        user: { id: currentUser.id },
        group: { id: input.groupId },
      });

      // Create a map of item -> lastReadAt
      const lastReadMap = new Map<string, Date>();
      for (const record of readRecords) {
        lastReadMap.set(record.item.id, record.lastReadAt);
      }

      // Count unread comments for each item
      for (const itemId of input.itemIds) {
        const lastReadAt = lastReadMap.get(itemId);

        // Get comments for this item
        const comments = await ctx.em.find(
          Comment,
          {
            item: { id: itemId },
            group: { id: input.groupId },
            ...(lastReadAt ? { createdAt: { $gt: lastReadAt } } : {}),
          },
          { populate: ['user'] }
        );

        // Filter based on visibility (owner sees fewer comments)
        const visibleComments = comments.filter((comment) => {
          if (!isWishlistOwner) return true;
          const isOwnComment = comment.user.email === ctx.user.email;
          return isOwnComment || comment.visibleToOwner;
        });

        result[itemId] = visibleComments.length;
      }

      return result;
    }),
});
