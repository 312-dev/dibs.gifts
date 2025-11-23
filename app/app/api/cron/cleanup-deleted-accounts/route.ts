import { NextRequest, NextResponse } from 'next/server';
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

  if (authHeader !== `Bearer ${cronSecret}`) {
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
 */
async function permanentlyDeleteUser(em: Awaited<ReturnType<typeof getORM>>['em'], user: User) {
  // 1. Delete user's reactions
  const reactions = await em.find(Reaction, { user });
  await em.remove(reactions).flush();

  // 2. Delete user's comment read tracking
  const commentReads = await em.find(CommentRead, { user });
  await em.remove(commentReads).flush();

  // 3. Delete user's comments (including nested replies)
  // First delete replies (comments with parentComment), then top-level comments
  const userComments = await em.find(Comment, { user });
  // Delete in order to avoid FK constraint issues
  for (const comment of userComments) {
    // First delete any replies to this comment
    const replies = await em.find(Comment, { parentComment: comment });
    await em.remove(replies).flush();
  }
  await em.remove(userComments).flush();

  // 4. Release all user's dibs
  const dibs = await em.find(Dib, { user });
  await em.remove(dibs).flush();

  // 5. Delete user's notifications
  const notifications = await em.find(Notification, { user });
  await em.remove(notifications).flush();

  // 6. Delete user's gift ideas (off-list ideas they added for others)
  const giftIdeas = await em.find(GiftIdea, { addedByUser: user });
  // Also need to delete dibs on these gift ideas first
  for (const giftIdea of giftIdeas) {
    const ideaDibs = await em.find(Dib, { giftIdea });
    await em.remove(ideaDibs).flush();
  }
  await em.remove(giftIdeas).flush();

  // 7. Handle group invites created by user - set createdBy to null or delete
  const groupInvites = await em.find(GroupInvite, { createdBy: user });
  await em.remove(groupInvites).flush();

  // 8. Handle group blocks where user was the blocker
  const groupBlocks = await em.find(GroupBlock, { blockedBy: user });
  await em.remove(groupBlocks).flush();

  // 9. Clear user references from items (SET NULL for addedByUser and assignedTo)
  // Items added by this user to other people's wishlists
  const itemsAddedByUser = await em.find(Item, { addedByUser: user });
  for (const item of itemsAddedByUser) {
    item.addedByUser = undefined;
  }
  await em.flush();

  // Items assigned to this user
  const itemsAssignedToUser = await em.find(Item, { assignedTo: user });
  for (const item of itemsAssignedToUser) {
    item.assignedTo = undefined;
  }
  await em.flush();

  // 10. Delete user's wishlists and their items
  const wishlists = await em.find(Wishlist, { owner: user });
  for (const wishlist of wishlists) {
    // Get all items in the wishlist
    const items = await em.find(Item, { wishlist });

    // Delete dibs on these items first
    for (const item of items) {
      const itemDibs = await em.find(Dib, { item });
      await em.remove(itemDibs).flush();

      // Delete comments on these items
      const itemComments = await em.find(Comment, { item });
      // Delete replies first
      for (const comment of itemComments) {
        const replies = await em.find(Comment, { parentComment: comment });
        await em.remove(replies).flush();
      }
      await em.remove(itemComments).flush();

      // Delete reactions on these items
      const itemReactions = await em.find(Reaction, { item });
      await em.remove(itemReactions).flush();

      // Delete comment read records for these items
      const itemCommentReads = await em.find(CommentRead, { item });
      await em.remove(itemCommentReads).flush();
    }

    // Delete gift ideas for this wishlist
    const wishlistGiftIdeas = await em.find(GiftIdea, { wishlist });
    for (const giftIdea of wishlistGiftIdeas) {
      const ideaDibs = await em.find(Dib, { giftIdea });
      await em.remove(ideaDibs).flush();
    }
    await em.remove(wishlistGiftIdeas).flush();

    // Now delete the items
    await em.remove(items).flush();
  }
  await em.remove(wishlists).flush();

  // 11. Remove from all group memberships
  const memberships = await em.find(GroupMembership, { user });
  await em.remove(memberships).flush();

  // 12. Finally, delete the user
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
