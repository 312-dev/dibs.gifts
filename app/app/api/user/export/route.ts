import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { Wishlist } from '@/entities/wishlist/Wishlist.entity';
import { Item } from '@/entities/item/Item.entity';
import { Dib } from '@/entities/dib/Dib.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { decryptAddress } from '@/lib/utils/encryption';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orm = await getORM();
    const em = orm.em.fork();

    // Find the user
    const user = await em.findOne(User, { email: session.user.email });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Fetch all user's wishlists with items
    const wishlists = await em.find(
      Wishlist,
      { owner: user },
      { populate: ['event'] }
    );

    // Fetch all items from user's wishlists
    const items = await em.find(Item, {
      wishlist: { $in: wishlists.map((w) => w.id) },
    });

    // Fetch all dibs made by the user
    const dibs = await em.find(
      Dib,
      { user },
      { populate: ['item', 'giftIdea', 'group'] }
    );

    // Fetch all comments made by the user
    const comments = await em.find(Comment, { user });

    // Fetch all group memberships
    const memberships = await em.find(
      GroupMembership,
      { user },
      { populate: ['group'] }
    );

    // Decrypt shipping address if present
    let shippingAddress = null;
    if (user.shippingAddress?.encrypted) {
      try {
        shippingAddress = decryptAddress(user.shippingAddress);
      } catch {
        shippingAddress = { error: 'Could not decrypt address' };
      }
    }

    // Build export data
    const exportData = {
      exportDate: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        birthDate: user.birthDate?.toISOString(),
        shippingAddress,
        themePreference: user.themePreference,
        giftPreferences: user.giftPreferences,
        allowOfflistIdeas: user.allowOfflistIdeas,
        showAge: user.showAge,
        notificationPreferences: user.notificationPreferences,
        homePagePreference: user.homePagePreference,
        createdAt: user.createdAt?.toISOString(),
        updatedAt: user.updatedAt?.toISOString(),
        privacyConsentTimestamp: user.privacyConsentTimestamp?.toISOString(),
        emailConsentTimestamp: user.emailConsentTimestamp?.toISOString(),
      },
      wishlists: wishlists.map((w) => ({
        id: w.id,
        name: w.name,
        type: w.type,
        description: w.description,
        visibility: w.visibility,
        status: w.status,
        settings: w.settings,
        createdAt: w.createdAt?.toISOString(),
        updatedAt: w.updatedAt?.toISOString(),
        eventName: w.event?.name,
      })),
      items: items.map((item) => ({
        id: item.id,
        wishlistId: item.wishlist.id,
        name: item.name,
        notes: item.notes,
        url: item.url,
        price: item.price,
        quantity: item.quantity,
        priority: item.priority,
        size: item.size,
        color: item.color,
        createdAt: item.createdAt?.toISOString(),
        updatedAt: item.updatedAt?.toISOString(),
      })),
      dibs: dibs.map((dib) => ({
        id: dib.id,
        itemId: dib.item?.id,
        itemName: dib.item?.name,
        giftIdeaId: dib.giftIdea?.id,
        groupName: dib.group?.name,
        type: dib.type,
        quantity: dib.quantity,
        purchased: dib.purchased,
        purchasedAt: dib.purchasedAt?.toISOString(),
        createdAt: dib.createdAt?.toISOString(),
      })),
      comments: comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        visibleToOwner: comment.visibleToOwner,
        createdAt: comment.createdAt?.toISOString(),
        updatedAt: comment.updatedAt?.toISOString(),
      })),
      groupMemberships: memberships.map((m) => ({
        groupId: m.group.id,
        groupName: m.group.name,
        role: m.role,
        joinedAt: m.joinedAt?.toISOString(),
      })),
    };

    // Return as downloadable JSON file
    const filename = `wishlist-data-export-${new Date().toISOString().split('T')[0]}.json`;

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting user data:', error);
    return NextResponse.json(
      { error: 'Failed to export user data' },
      { status: 500 }
    );
  }
}
