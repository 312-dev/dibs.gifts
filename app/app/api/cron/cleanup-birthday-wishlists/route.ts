import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getORM } from '@/lib/db/orm';
import { Wishlist, WishlistType } from '@/entities/wishlist/Wishlist.entity';
import { Item } from '@/entities/item/Item.entity';
import { Dib } from '@/entities/dib/Dib.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { Reaction } from '@/entities/reaction/Reaction.entity';
import { sanitizeErrorForClient, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';

const GRACE_PERIOD_DAYS = 7;

/**
 * Cron endpoint to clean up birthday wishlists after the grace period.
 *
 * After a birthday passes and the 7-day grace period ends:
 * - Items that were fully dibbed (before the birthday) are removed
 * - Items that were partially dibbed have their quantity reduced to the undibbed amount
 * - All dibs from before the birthday are cleared
 *
 * This should be called by an external cron service (e.g., GitHub Actions)
 *
 * Security: Requires CRON_SECRET header to match environment variable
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

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // Find all BIRTHDAY wishlists with owners who have a birthDate
    const birthdayWishlists = await em.find(
      Wishlist,
      { type: WishlistType.BIRTHDAY },
      { populate: ['owner'] }
    );

    let totalWishlistsProcessed = 0;
    let totalItemsRemoved = 0;
    let totalItemsUpdated = 0;
    let totalDibsCleared = 0;
    const errors: string[] = [];

    for (const wishlist of birthdayWishlists) {
      try {
        const owner = wishlist.owner;
        if (!owner.birthDate) {
          continue;
        }

        // Calculate the last birthday date
        const birthDate = new Date(owner.birthDate);
        const birthMonth = birthDate.getUTCMonth();
        const birthDay = birthDate.getUTCDate();

        // Get this year's birthday
        const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));

        // Calculate days since this year's birthday
        const daysSinceBirthday = Math.floor(
          (todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24)
        );

        // Determine the last birthday date
        let lastBirthdayDate: Date;
        if (daysSinceBirthday < 0) {
          // Birthday is still upcoming this year, so last birthday was last year
          lastBirthdayDate = new Date(Date.UTC(todayUTC.getUTCFullYear() - 1, birthMonth, birthDay));
        } else {
          lastBirthdayDate = thisYearBirthday;
        }

        // Grace period ends 7 days after the birthday
        const gracePeriodEndDate = new Date(lastBirthdayDate);
        gracePeriodEndDate.setUTCDate(gracePeriodEndDate.getUTCDate() + GRACE_PERIOD_DAYS);

        const isAfterGracePeriod = todayUTC.getTime() > gracePeriodEndDate.getTime();

        // Only clean up if we're past the grace period
        if (!isAfterGracePeriod) {
          continue;
        }

        // Check if we've already cleaned up for this birthday cycle
        if (wishlist.lastBirthdayCleanup && wishlist.lastBirthdayCleanup >= lastBirthdayDate) {
          continue;
        }

        // Get all items for this wishlist that were created before the birthday
        const items = await em.find(
          Item,
          {
            wishlist: { id: wishlist.id },
            createdAt: { $lt: lastBirthdayDate },
          },
          { populate: ['dibs'] }
        );

        let itemsRemoved = 0;
        let itemsUpdated = 0;
        let dibsCleared = 0;

        for (const item of items) {
          // Get dibs that were created before the birthday
          const dibsBeforeBirthday = item.dibs.getItems().filter(
            (dib) => dib.createdAt < lastBirthdayDate
          );

          if (dibsBeforeBirthday.length === 0) {
            continue;
          }

          // Calculate total dibbed quantity before birthday
          const dibbedQuantity = dibsBeforeBirthday.reduce((sum, dib) => sum + dib.quantity, 0);

          // Calculate remaining quantity (undibbed portion)
          const remainingQuantity = item.quantity - dibbedQuantity;

          if (remainingQuantity <= 0) {
            // Item was fully dibbed - remove the item and all its dibs/comments/reactions
            const itemId = item.id;

            // Get all related data
            const [allDibs, allComments, allReactions] = await Promise.all([
              em.find(Dib, { item: { id: itemId } }),
              em.find(Comment, { item: { id: itemId } }),
              em.find(Reaction, { item: { id: itemId } }),
            ]);

            // Remove comments first (including replies)
            if (allComments.length > 0) {
              const commentIds = allComments.map(c => c.id);
              const replies = await em.find(Comment, {
                parentComment: { id: { $in: commentIds } }
              });
              replies.forEach(r => em.remove(r));
            }

            allDibs.forEach(d => em.remove(d));
            allComments.forEach(c => em.remove(c));
            allReactions.forEach(r => em.remove(r));
            em.remove(item);

            dibsCleared += allDibs.length;
            itemsRemoved++;
          } else {
            // Item was partially dibbed - update quantity and remove old dibs
            item.quantity = remainingQuantity;

            // Only remove the dibs that were created before the birthday
            for (const dib of dibsBeforeBirthday) {
              em.remove(dib);
              dibsCleared++;
            }
            itemsUpdated++;
          }
        }

        // Mark that we've cleaned up for this birthday cycle
        wishlist.lastBirthdayCleanup = new Date();

        if (itemsRemoved > 0 || itemsUpdated > 0 || dibsCleared > 0) {
          await em.flush();
          totalWishlistsProcessed++;
          totalItemsRemoved += itemsRemoved;
          totalItemsUpdated += itemsUpdated;
          totalDibsCleared += dibsCleared;

          console.log(
            `[CRON] Cleaned up birthday wishlist ${wishlist.id}: ` +
            `${itemsRemoved} items removed, ${itemsUpdated} items updated, ${dibsCleared} dibs cleared`
          );
        } else {
          // Still mark as cleaned even if nothing to clean
          await em.flush();
        }
      } catch (error) {
        errors.push(`Failed to clean up wishlist`);
        console.error(`[CRON] Error cleaning up wishlist:`, sanitizeErrorForLog(error));
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${totalWishlistsProcessed} birthday wishlists`,
      stats: {
        wishlistsProcessed: totalWishlistsProcessed,
        itemsRemoved: totalItemsRemoved,
        itemsUpdated: totalItemsUpdated,
        dibsCleared: totalDibsCleared,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('[CRON] Error in birthday cleanup job:', sanitizeErrorForLog(error));
    return NextResponse.json(
      {
        success: false,
        error: sanitizeErrorForClient(error),
      },
      { status: 500 }
    );
  }
}

// GET for health check / status
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // Count birthday wishlists that need cleanup
    const birthdayWishlists = await em.find(
      Wishlist,
      { type: WishlistType.BIRTHDAY },
      { populate: ['owner'] }
    );

    let needsCleanup = 0;

    for (const wishlist of birthdayWishlists) {
      const owner = wishlist.owner;
      if (!owner.birthDate) continue;

      const birthDate = new Date(owner.birthDate);
      const birthMonth = birthDate.getUTCMonth();
      const birthDay = birthDate.getUTCDate();
      const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));
      const daysSinceBirthday = Math.floor(
        (todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24)
      );

      let lastBirthdayDate: Date;
      if (daysSinceBirthday < 0) {
        lastBirthdayDate = new Date(Date.UTC(todayUTC.getUTCFullYear() - 1, birthMonth, birthDay));
      } else {
        lastBirthdayDate = thisYearBirthday;
      }

      const gracePeriodEndDate = new Date(lastBirthdayDate);
      gracePeriodEndDate.setUTCDate(gracePeriodEndDate.getUTCDate() + GRACE_PERIOD_DAYS);

      const isAfterGracePeriod = todayUTC.getTime() > gracePeriodEndDate.getTime();
      const alreadyCleaned = wishlist.lastBirthdayCleanup && wishlist.lastBirthdayCleanup >= lastBirthdayDate;

      if (isAfterGracePeriod && !alreadyCleaned) {
        needsCleanup++;
      }
    }

    return NextResponse.json({
      success: true,
      status: 'healthy',
      totalBirthdayWishlists: birthdayWishlists.length,
      needsCleanup,
    });
  } catch (error) {
    console.error('[CRON] Error in birthday status check:', sanitizeErrorForLog(error));
    return NextResponse.json(
      { error: sanitizeErrorForClient(error) },
      { status: 500 }
    );
  }
}
