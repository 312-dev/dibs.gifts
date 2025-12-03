import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { sanitizeErrorForClient, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';
import { Wishlist } from '@/entities/wishlist/Wishlist.entity';
import { Item } from '@/entities/item/Item.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { Reaction } from '@/entities/reaction/Reaction.entity';
import { Dib } from '@/entities/dib/Dib.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { Notification } from '@/entities/notification/Notification.entity';
import { ItemType } from '@/entities/item/Item.entity';
import { CommentRead } from '@/entities/comment_read/CommentRead.entity';

/**
 * Cron endpoint to permanently delete placeholder user accounts that haven't been claimed after 30 days.
 *
 * This should be called by an external cron service (e.g., Vercel Cron, GitHub Actions, cron-job.org)
 *
 * Security: Requires CRON_SECRET header to match environment variable
 *
 * Usage:
 *   curl -X POST https://your-domain.com/api/cron/cleanup-placeholder-users \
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

    // Find all placeholder users created more than 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const placeholderUsersToDelete = await em.find(User, {
      isPlaceholder: true,
      placeholderCreatedAt: { $lte: thirtyDaysAgo },
    });

    if (placeholderUsersToDelete.length === 0) {
      console.log('[CRON] No placeholder users to delete');
      return NextResponse.json({
        success: true,
        message: 'No placeholder users to delete',
        deletedCount: 0,
      });
    }

    console.log(`[CRON] Found ${placeholderUsersToDelete.length} placeholder user(s) to permanently delete`);

    let deletedCount = 0;
    const errors: string[] = [];

    for (const user of placeholderUsersToDelete) {
      try {
        await permanentlyDeletePlaceholderUser(em, user);
        deletedCount++;
        console.log(`[CRON] Permanently deleted placeholder user: ${user.id} (${user.email})`);
      } catch (error) {
        errors.push(`Failed to delete placeholder user ${user.email}`);
        console.error(`[CRON] Error deleting placeholder user:`, sanitizeErrorForLog(error));
      }
    }

    return NextResponse.json({
      success: true,
      message: `Deleted ${deletedCount} of ${placeholderUsersToDelete.length} placeholder accounts`,
      deletedCount,
      totalScheduled: placeholderUsersToDelete.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('[CRON] Error in cleanup job:', sanitizeErrorForLog(error));
    return NextResponse.json(
      {
        success: false,
        error: sanitizeErrorForClient(error),
      },
      { status: 500 }
    );
  }
}

/**
 * Permanently delete a placeholder user and all associated data.
 * Similar to permanentlyDeleteUser but optimized for placeholder users.
 */
async function permanentlyDeletePlaceholderUser(em: Awaited<ReturnType<typeof getORM>>['em'], user: User) {
  // Phase 1: Fetch all user-related entities in parallel
  const [
    reactions, commentReads, dibs, notifications, userComments,
    giftIdeas, wishlists, memberships
  ] = await Promise.all([
    em.find(Reaction, { user }),
    em.find(CommentRead, { user }),
    em.find(Dib, { user }),
    em.find(Notification, { user }),
    em.find(Comment, { user }),
    em.find(Item, { addedByUser: user, type: ItemType.GIFT_IDEA }),
    em.find(Wishlist, { owner: user }),
    em.find(GroupMembership, { user }),
  ]);

  // Phase 2: Fetch nested data that depends on Phase 1 results
  const commentIds = userComments.map(c => c.id);
  const giftIdeaIds = giftIdeas.map(gi => gi.id);
  const wishlistIds = wishlists.map(w => w.id);

  const [commentReplies, giftIdeaDibs, wishlistItems] = await Promise.all([
    commentIds.length > 0
      ? em.find(Comment, { parentComment: { id: { $in: commentIds } } })
      : Promise.resolve([]),
    giftIdeaIds.length > 0
      ? em.find(Dib, { item: { id: { $in: giftIdeaIds } } })
      : Promise.resolve([]),
    wishlistIds.length > 0
      ? em.find(Item, { wishlist: { id: { $in: wishlistIds } } })
      : Promise.resolve([]),
  ]);

  // Phase 3: Fetch item-related data for wishlists
  const itemIds = wishlistItems.map(i => i.id);
  let itemDibs: Dib[] = [];
  let itemComments: Comment[] = [];
  let itemReactions: Reaction[] = [];
  let itemCommentReads: CommentRead[] = [];
  let itemCommentReplies: Comment[] = [];

  if (itemIds.length > 0) {
    [itemDibs, itemComments, itemReactions, itemCommentReads] = await Promise.all([
      em.find(Dib, { item: { id: { $in: itemIds } } }),
      em.find(Comment, { item: { id: { $in: itemIds } } }),
      em.find(Reaction, { item: { id: { $in: itemIds } } }),
      em.find(CommentRead, { item: { id: { $in: itemIds } } }),
    ]);

    // Get replies to item comments
    if (itemComments.length > 0) {
      const itemCommentIds = itemComments.map(c => c.id);
      itemCommentReplies = await em.find(Comment, {
        parentComment: { id: { $in: itemCommentIds } }
      });
    }
  }

  // Phase 4: Clear user references with native updates (no flush needed)
  await Promise.all([
    em.nativeUpdate(Item, { addedByUser: user }, { addedByUser: null }),
    em.nativeUpdate(Item, { assignedTo: user }, { assignedTo: null }),
  ]);

  // Phase 5: Mark all entities for removal (order matters due to foreign keys)
  // Remove comment replies first (nested comments)
  commentReplies.forEach(r => em.remove(r));
  itemCommentReplies.forEach(r => em.remove(r));

  // Remove item-related data
  itemDibs.forEach(d => em.remove(d));
  itemComments.forEach(c => em.remove(c));
  itemReactions.forEach(r => em.remove(r));
  itemCommentReads.forEach(cr => em.remove(cr));

  // Remove user's direct data
  reactions.forEach(r => em.remove(r));
  commentReads.forEach(cr => em.remove(cr));
  dibs.forEach(d => em.remove(d));
  notifications.forEach(n => em.remove(n));
  userComments.forEach(c => em.remove(c));
  giftIdeaDibs.forEach(d => em.remove(d));
  giftIdeas.forEach(gi => em.remove(gi));

  // Remove wishlist items
  wishlistItems.forEach(i => em.remove(i));

  // Remove wishlists
  wishlists.forEach(w => em.remove(w));

  // Remove memberships
  memberships.forEach(m => em.remove(m));

  // Single flush for all removals
  await em.flush();

  // Finally, delete the user
  await em.removeAndFlush(user);
}

// Also support GET for health check / manual testing (without deletion)
export async function GET(request: NextRequest) {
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
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    // Calculate 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Just report status without deleting
    const [allPlaceholders, readyForDeletion] = await Promise.all([
      em.find(User, { isPlaceholder: true }),
      em.find(User, { isPlaceholder: true, placeholderCreatedAt: { $lte: thirtyDaysAgo } }),
    ]);

    return NextResponse.json({
      success: true,
      status: 'healthy',
      totalPlaceholders: allPlaceholders.length,
      readyForDeletion: readyForDeletion.length,
    });
  } catch (error) {
    console.error('[CRON] Error in status check:', sanitizeErrorForLog(error));
    return NextResponse.json(
      { error: sanitizeErrorForClient(error) },
      { status: 500 }
    );
  }
}
