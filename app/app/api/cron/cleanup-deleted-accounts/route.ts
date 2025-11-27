import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { Wishlist } from '@/entities/wishlist/Wishlist.entity';
import { Item } from '@/entities/item/Item.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { Reaction } from '@/entities/reaction/Reaction.entity';
import { Dib } from '@/entities/dib/Dib.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { Notification } from '@/entities/notification/Notification.entity';
import { GiftIdea } from '@/entities/gift-idea/GiftIdea.entity';
import { CommentRead } from '@/entities/comment_read/CommentRead.entity';
import { GroupInvite } from '@/entities/group_invite/GroupInvite.entity';
import { GroupBlock } from '@/entities/group_block/GroupBlock.entity';

/**
 * Cron endpoint to permanently delete accounts that have passed their grace period.
 *
 * This should be called by an external cron service (e.g., Vercel Cron, GitHub Actions, cron-job.org)
 *
 * Security: Requires CRON_SECRET header to match environment variable
 *
 * Usage:
 *   curl -X POST https://your-domain.com/api/cron/cleanup-deleted-accounts \
 *     -H "Authorization: Bearer YOUR_CRON_SECRET"
 */
export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error('[CRON] CRON_SECRET environment variable is not set');
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    );
  }

  // Use timing-safe comparison to prevent timing attacks
  const expectedHeader = `Bearer ${cronSecret}`;
  const authHeaderBuffer = Buffer.from(authHeader || '');
  const expectedBuffer = Buffer.from(expectedHeader);

  if (
    authHeaderBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(authHeaderBuffer, expectedBuffer)
  ) {
    console.error('[CRON] Unauthorized cron request');
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    // Find all users whose deletion grace period has passed
    const usersToDelete = await em.find(User, {
      deletedAt: { $ne: null },
      deletionScheduledFor: { $lte: new Date() },
    });

    if (usersToDelete.length === 0) {
      console.log('[CRON] No accounts to delete');
      return NextResponse.json({
        success: true,
        message: 'No accounts to delete',
        deletedCount: 0,
      });
    }

    console.log(`[CRON] Found ${usersToDelete.length} account(s) to permanently delete`);

    let deletedCount = 0;
    const errors: string[] = [];

    for (const user of usersToDelete) {
      try {
        await permanentlyDeleteUser(em, user);
        deletedCount++;
        console.log(`[CRON] Permanently deleted user: ${user.id}`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`User ${user.id}: ${errorMessage}`);
        console.error(`[CRON] Error deleting user ${user.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Deleted ${deletedCount} of ${usersToDelete.length} accounts`,
      deletedCount,
      totalScheduled: usersToDelete.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('[CRON] Error in cleanup job:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * Permanently delete a user and all associated data.
 * This is the complete GDPR-compliant deletion cascade.
 *
 * Optimized with batch queries to avoid N+1 patterns.
 */
async function permanentlyDeleteUser(em: Awaited<ReturnType<typeof getORM>>['em'], user: User) {
  // 1. Batch delete user's reactions, comment reads, dibs, notifications
  // These are independent and can be done in parallel
  const [reactions, commentReads, dibs, notifications] = await Promise.all([
    em.find(Reaction, { user }),
    em.find(CommentRead, { user }),
    em.find(Dib, { user }),
    em.find(Notification, { user }),
  ]);

  // Remove all at once, then flush once
  reactions.forEach(r => em.remove(r));
  commentReads.forEach(cr => em.remove(cr));
  dibs.forEach(d => em.remove(d));
  notifications.forEach(n => em.remove(n));
  await em.flush();

  // 2. Delete user's comments (including nested replies) - batch approach
  const userComments = await em.find(Comment, { user });
  if (userComments.length > 0) {
    const commentIds = userComments.map(c => c.id);
    // Batch-find all replies to user's comments in one query
    const allReplies = await em.find(Comment, {
      parentComment: { id: { $in: commentIds } }
    });
    allReplies.forEach(r => em.remove(r));
    await em.flush();
  }
  userComments.forEach(c => em.remove(c));
  await em.flush();

  // 3. Delete user's gift ideas (off-list ideas they added for others)
  const giftIdeas = await em.find(GiftIdea, { addedByUser: user });
  if (giftIdeas.length > 0) {
    const giftIdeaIds = giftIdeas.map(gi => gi.id);
    // Batch-find all dibs on gift ideas in one query
    const ideaDibs = await em.find(Dib, {
      giftIdea: { id: { $in: giftIdeaIds } }
    });
    ideaDibs.forEach(d => em.remove(d));
    await em.flush();
  }
  giftIdeas.forEach(gi => em.remove(gi));
  await em.flush();

  // 4. Handle group invites and blocks - can be done in parallel
  const [groupInvites, groupBlocks] = await Promise.all([
    em.find(GroupInvite, { createdBy: user }),
    em.find(GroupBlock, { blockedBy: user }),
  ]);
  groupInvites.forEach(gi => em.remove(gi));
  groupBlocks.forEach(gb => em.remove(gb));
  await em.flush();

  // 5. Clear user references from items (SET NULL for addedByUser and assignedTo)
  // Use native query for batch update instead of loading all items
  await em.nativeUpdate(Item, { addedByUser: user }, { addedByUser: null });
  await em.nativeUpdate(Item, { assignedTo: user }, { assignedTo: null });

  // 6. Delete user's wishlists and their items - optimized batch approach
  const wishlists = await em.find(Wishlist, { owner: user });
  if (wishlists.length > 0) {
    const wishlistIds = wishlists.map(w => w.id);

    // Batch-find all items in user's wishlists
    const items = await em.find(Item, {
      wishlist: { id: { $in: wishlistIds } }
    });

    if (items.length > 0) {
      const itemIds = items.map(i => i.id);

      // Batch-find all related data for items in one query each
      const [itemDibs, itemComments, itemReactions, itemCommentReads] = await Promise.all([
        em.find(Dib, { item: { id: { $in: itemIds } } }),
        em.find(Comment, { item: { id: { $in: itemIds } } }),
        em.find(Reaction, { item: { id: { $in: itemIds } } }),
        em.find(CommentRead, { item: { id: { $in: itemIds } } }),
      ]);

      // Batch-find all replies to item comments
      if (itemComments.length > 0) {
        const itemCommentIds = itemComments.map(c => c.id);
        const commentReplies = await em.find(Comment, {
          parentComment: { id: { $in: itemCommentIds } }
        });
        commentReplies.forEach(r => em.remove(r));
      }

      // Remove all item-related data
      itemDibs.forEach(d => em.remove(d));
      itemComments.forEach(c => em.remove(c));
      itemReactions.forEach(r => em.remove(r));
      itemCommentReads.forEach(cr => em.remove(cr));
      await em.flush();

      // Remove items
      items.forEach(i => em.remove(i));
      await em.flush();
    }

    // Batch-find all gift ideas for user's wishlists
    const wishlistGiftIdeas = await em.find(GiftIdea, {
      wishlist: { id: { $in: wishlistIds } }
    });
    if (wishlistGiftIdeas.length > 0) {
      const giftIdeaIds = wishlistGiftIdeas.map(gi => gi.id);
      const ideaDibs = await em.find(Dib, {
        giftIdea: { id: { $in: giftIdeaIds } }
      });
      ideaDibs.forEach(d => em.remove(d));
      await em.flush();

      wishlistGiftIdeas.forEach(gi => em.remove(gi));
      await em.flush();
    }

    // Remove wishlists
    wishlists.forEach(w => em.remove(w));
    await em.flush();
  }

  // 7. Remove from all group memberships
  const memberships = await em.find(GroupMembership, { user });
  memberships.forEach(m => em.remove(m));
  await em.flush();

  // 8. Finally, delete the user
  // Note: Account, Session, EmailChangeRequest, PasswordResetRequest, and GroupBlock (blockedUser)
  // are handled by database CASCADE on delete
  await em.removeAndFlush(user);
}

// Also support GET for health check / manual testing (without deletion)
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    // Just report status without deleting
    const usersScheduledForDeletion = await em.find(User, {
      deletedAt: { $ne: null },
    });

    const usersReadyForDeletion = usersScheduledForDeletion.filter(
      (u) => u.deletionScheduledFor && u.deletionScheduledFor <= new Date()
    );

    return NextResponse.json({
      success: true,
      status: 'healthy',
      scheduledForDeletion: usersScheduledForDeletion.length,
      readyForDeletion: usersReadyForDeletion.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
