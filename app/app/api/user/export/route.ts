import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth-options';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { Wishlist } from '@/entities/wishlist/Wishlist.entity';
import { WishlistCollaborator } from '@/entities/wishlist/WishlistCollaborator.entity';
import { WishlistInvite } from '@/entities/wishlist/WishlistInvite.entity';
import { WishlistLink } from '@/entities/wishlist/WishlistLink.entity';
import { Item } from '@/entities/item/Item.entity';
import { Dib } from '@/entities/dib/Dib.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { Group } from '@/entities/group/Group.entity';
import { GroupInvite } from '@/entities/group_invite/GroupInvite.entity';
import { GroupBlock } from '@/entities/group_block/GroupBlock.entity';
import { Event } from '@/entities/event/Event.entity';
import { Reaction } from '@/entities/reaction/Reaction.entity';
import { ItemType } from '@/entities/item/Item.entity';
import { Notification } from '@/entities/notification/Notification.entity';
import { SentNotification } from '@/entities/notification/SentNotification.entity';
import { PushSubscription } from '@/entities/push-subscription/PushSubscription.entity';
import { Account } from '@/entities/auth/Account.entity';
import { decryptAddress, decryptPaymentMethods, PaymentMethods } from '@/lib/utils/encryption';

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

    // Parallelize independent queries for better performance
    // These queries don't depend on each other, so they can run concurrently
    const [
      wishlists,
      dibs,
      comments,
      memberships,
      ownedGroups,
      reactions,
      giftIdeas,
      notifications,
      sentNotifications,
      pushSubscriptions,
      accounts,
      groupInvitesCreated,
      groupBlocks,
      wishlistCollaborations,
      wishlistInvitesReceived,
      wishlistInvitesSent,
      eventsCreated,
    ] = await Promise.all([
      em.find(Wishlist, { owner: user }, { populate: ['event'] }),
      em.find(Dib, { user }, { populate: ['item', 'group'] }),
      em.find(Comment, { user }, { populate: ['item', 'group', 'parentComment', 'replyToUser'] }),
      em.find(GroupMembership, { user }, { populate: ['group'] }),
      em.find(Group, { superAdmin: user }),
      em.find(Reaction, { user }, { populate: ['item', 'group'] }),
      // Gift ideas are now Items with type = GIFT_IDEA
      em.find(Item, { addedByUser: user, type: ItemType.GIFT_IDEA }, { populate: ['wishlist'] }),
      em.find(Notification, { user }),
      em.find(SentNotification, { actor: user }),
      em.find(PushSubscription, { user }),
      em.find(Account, { user }),
      em.find(GroupInvite, { createdBy: user }, { populate: ['group'] }),
      em.find(GroupBlock, { $or: [{ blockedUser: user }, { blockedBy: user }] }, { populate: ['group', 'blockedUser', 'blockedBy'] }),
      em.find(WishlistCollaborator, { user }, { populate: ['wishlist', 'addedBy'] }),
      em.find(WishlistInvite, { invitedUser: user }, { populate: ['wishlist', 'invitedBy'] }),
      em.find(WishlistInvite, { invitedBy: user }, { populate: ['wishlist', 'invitedUser'] }),
      em.find(Event, { createdBy: user }, { populate: ['group'] }),
    ]);

    // Items query depends on wishlists, so it runs after the parallel queries
    const items = await em.find(Item, {
      wishlist: { $in: wishlists.map((w) => w.id) },
    });

    // Get wishlist links for user's wishlists (symmetric - check both sides)
    const wishlistIds = wishlists.map((w) => w.id);
    const wishlistLinks = await em.find(WishlistLink, {
      $or: [
        { wishlistA: { $in: wishlistIds } },
        { wishlistB: { $in: wishlistIds } },
      ],
    }, { populate: ['wishlistA', 'wishlistB'] });

    // Decrypt shipping address if present
    let shippingAddress = null;
    if (user.shippingAddress?.encrypted) {
      try {
        shippingAddress = decryptAddress(user.shippingAddress);
      } catch {
        shippingAddress = { error: 'Could not decrypt address' };
      }
    }

    // Decrypt payment methods if encrypted
    let paymentMethods: PaymentMethods | { error: string } | undefined;
    if (user.paymentMethods) {
      if (user.paymentMethodsEncrypted) {
        try {
          paymentMethods = decryptPaymentMethods(user.paymentMethods as unknown as { encrypted: string });
        } catch {
          paymentMethods = { error: 'Could not decrypt payment methods' };
        }
      } else {
        // Legacy plaintext data
        paymentMethods = user.paymentMethods;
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
        customAvatarUrl: user.customAvatarUrl,
        originalAvatarUrl: user.originalAvatarUrl,
        generatedAvatarUrl: user.generatedAvatarUrl,
        avatarStyle: user.avatarStyle,
        avatarSeed: user.avatarSeed,
        themePreference: user.themePreference,
        giftPreferences: user.giftPreferences,
        allowOfflistIdeas: user.allowOfflistIdeas,
        hasCompletedOnboarding: user.hasCompletedOnboarding,
        showAge: user.showAge,
        notificationPreferences: user.notificationPreferences,
        spendLimits: user.spendLimits,
        homePagePreference: user.homePagePreference,
        paymentMethods,
        emailPreferences: user.emailPreferences,
        emailVerified: user.emailVerified?.toISOString(),
        createdAt: user.createdAt?.toISOString(),
        updatedAt: user.updatedAt?.toISOString(),
        privacyConsentTimestamp: user.privacyConsentTimestamp?.toISOString(),
        emailConsentTimestamp: user.emailConsentTimestamp?.toISOString(),
        deletedAt: user.deletedAt?.toISOString(),
        deletionScheduledFor: user.deletionScheduledFor?.toISOString(),
      },
      wishlists: wishlists.map((w) => ({
        id: w.id,
        name: w.name,
        type: w.type,
        description: w.description,
        visibility: w.visibility,
        sharedWithGroupIds: w.sharedWithGroupIds,
        shareToken: w.shareToken,
        status: w.status,
        settings: w.settings,
        giftPreferences: w.giftPreferences,
        shippingAddress: w.shippingAddress,
        createdAt: w.createdAt?.toISOString(),
        updatedAt: w.updatedAt?.toISOString(),
        archivedAt: w.archivedAt?.toISOString(),
        eventName: w.event?.name,
        eventId: w.event?.id,
      })),
      wishlistLinks: wishlistLinks.map((link) => ({
        id: link.id,
        wishlistAId: link.wishlistA.id,
        wishlistAName: link.wishlistA.name,
        wishlistBId: link.wishlistB.id,
        wishlistBName: link.wishlistB.name,
        createdAt: link.createdAt?.toISOString(),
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
        thumbnailUrl: item.thumbnailUrl,
        size: item.size,
        color: item.color,
        colorHex: item.colorHex,
        sortOrder: item.sortOrder,
        allowGroupDibs: item.allowGroupDibs,
        shipDirectlyToOwner: item.shipDirectlyToOwner,
        viewCount: item.viewCount,
        createdAt: item.createdAt?.toISOString(),
        updatedAt: item.updatedAt?.toISOString(),
      })),
      dibs: dibs.map((dib) => ({
        id: dib.id,
        itemId: dib.item?.id,
        itemName: dib.item?.name,
        itemType: dib.item?.type,
        groupId: dib.group?.id,
        groupName: dib.group?.name,
        type: dib.type,
        groupDibId: dib.groupDibId,
        contributionAmount: dib.contributionAmount,
        participantPurchased: dib.participantPurchased,
        participantPurchasedAt: dib.participantPurchasedAt?.toISOString(),
        participantSettled: dib.participantSettled,
        participantSettledAt: dib.participantSettledAt?.toISOString(),
        deadline: dib.deadline?.toISOString(),
        isAnonymousToOutsiders: dib.isAnonymousToOutsiders,
        quantity: dib.quantity,
        purchased: dib.purchased,
        purchasedAt: dib.purchasedAt?.toISOString(),
        createdAt: dib.createdAt?.toISOString(),
      })),
      comments: comments.map((comment) => ({
        id: comment.id,
        itemId: comment.item?.id,
        groupId: comment.group?.id,
        content: comment.content,
        visibleToOwner: comment.visibleToOwner,
        parentCommentId: comment.parentComment?.id,
        replyToUserId: comment.replyToUser?.id,
        createdAt: comment.createdAt?.toISOString(),
        updatedAt: comment.updatedAt?.toISOString(),
      })),
      reactions: reactions.map((r) => ({
        id: r.id,
        itemId: r.item?.id,
        groupId: r.group?.id,
        emoji: r.emoji,
        createdAt: r.createdAt?.toISOString(),
      })),
      // Gift ideas are now stored as Items with type = GIFT_IDEA
      giftIdeas: giftIdeas.map((idea) => ({
        id: idea.id,
        wishlistId: idea.wishlist?.id,
        name: idea.name,
        notes: idea.notes,
        url: idea.url,
        price: idea.price,
        quantity: idea.quantity,
        thumbnailUrl: idea.thumbnailUrl,
        visibleToGroup: idea.visibleToGroup,
        allowGroupDibs: idea.allowGroupDibs,
        createdAt: idea.createdAt?.toISOString(),
        updatedAt: idea.updatedAt?.toISOString(),
      })),
      groupMemberships: memberships.map((m) => ({
        id: m.id,
        groupId: m.group.id,
        groupName: m.group.name,
        role: m.role,
        perGroupDisplayName: m.perGroupDisplayName,
        perGroupAvatarUrl: m.perGroupAvatarUrl,
        joinedAt: m.joinedAt?.toISOString(),
      })),
      ownedGroups: ownedGroups.map((g) => ({
        id: g.id,
        name: g.name,
        description: g.description,
        settings: g.settings,
        createdAt: g.createdAt?.toISOString(),
        updatedAt: g.updatedAt?.toISOString(),
      })),
      groupInvitesCreated: groupInvitesCreated.map((inv) => ({
        id: inv.id,
        groupId: inv.group?.id,
        groupName: inv.group?.name,
        type: inv.type,
        emailInvitedUser: inv.emailInvitedUser,
        usedCount: inv.usedCount,
        maxUses: inv.maxUses,
        expiresAt: inv.expiresAt?.toISOString(),
        isActive: inv.isActive,
        createdAt: inv.createdAt?.toISOString(),
      })),
      groupBlocks: groupBlocks.map((block) => ({
        id: block.id,
        groupId: block.group?.id,
        groupName: block.group?.name,
        blockedUserId: block.blockedUser?.id,
        blockedByUserId: block.blockedBy?.id,
        isBlockedUser: block.blockedUser?.id === user.id,
        createdAt: block.createdAt?.toISOString(),
      })),
      wishlistCollaborations: wishlistCollaborations.map((collab) => ({
        id: collab.id,
        wishlistId: collab.wishlist?.id,
        wishlistName: collab.wishlist?.name,
        addedById: collab.addedBy?.id,
        addedAt: collab.addedAt?.toISOString(),
      })),
      wishlistInvitesReceived: wishlistInvitesReceived.map((inv) => ({
        id: inv.id,
        wishlistId: inv.wishlist?.id,
        wishlistName: inv.wishlist?.name,
        invitedEmail: inv.invitedEmail,
        invitedById: inv.invitedBy?.id,
        status: inv.status,
        expiresAt: inv.expiresAt?.toISOString(),
        createdAt: inv.createdAt?.toISOString(),
        respondedAt: inv.respondedAt?.toISOString(),
      })),
      wishlistInvitesSent: wishlistInvitesSent.map((inv) => ({
        id: inv.id,
        wishlistId: inv.wishlist?.id,
        wishlistName: inv.wishlist?.name,
        invitedEmail: inv.invitedEmail,
        invitedUserId: inv.invitedUser?.id,
        status: inv.status,
        expiresAt: inv.expiresAt?.toISOString(),
        createdAt: inv.createdAt?.toISOString(),
        respondedAt: inv.respondedAt?.toISOString(),
      })),
      eventsCreated: eventsCreated.map((event) => ({
        id: event.id,
        groupId: event.group?.id,
        groupName: event.group?.name,
        name: event.name,
        description: event.description,
        icon: event.icon,
        startDate: event.startDate?.toISOString(),
        endDate: event.endDate?.toISOString(),
        membershipMode: event.membershipMode,
        listMode: event.listMode,
        isActive: event.isActive,
        createdAt: event.createdAt?.toISOString(),
        updatedAt: event.updatedAt?.toISOString(),
      })),
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        priority: n.priority,
        title: n.title,
        message: n.message,
        metadata: n.metadata,
        isRead: n.isRead,
        emailSent: n.emailSent,
        pushSent: n.pushSent,
        createdAt: n.createdAt?.toISOString(),
        readAt: n.readAt?.toISOString(),
      })),
      sentNotifications: sentNotifications.map((n) => ({
        id: n.id,
        type: n.type,
        priority: n.priority,
        title: n.title,
        message: n.message,
        recipientCount: n.recipientCount,
        metadata: n.metadata,
        createdAt: n.createdAt?.toISOString(),
      })),
      pushSubscriptions: pushSubscriptions.map((sub) => ({
        id: sub.id,
        // Note: Not exporting endpoint/p256dh/auth as they are device-specific keys
        userAgent: sub.userAgent,
        deviceName: sub.deviceName,
        isActive: sub.isActive,
        lastUsedAt: sub.lastUsedAt?.toISOString(),
        createdAt: sub.createdAt?.toISOString(),
      })),
      linkedAccounts: accounts.map((acc) => ({
        id: acc.id,
        type: acc.type,
        provider: acc.provider,
        // Note: Not exporting tokens/secrets for security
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
