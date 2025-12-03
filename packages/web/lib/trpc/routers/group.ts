import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { User } from '../../../entities/user/User.entity';
import { Event, EventMembershipMode } from '../../../entities/event/Event.entity';
import { Wishlist, WishlistType, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { GroupInvite, InviteType } from '../../../entities/group_invite/GroupInvite.entity';
import { GroupBlock } from '../../../entities/group_block/GroupBlock.entity';
import { Item } from '../../../entities/item/Item.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { SupportCode, SupportPermission } from '../../../entities/admin/SupportCode.entity';
import { AuditLog, AuditAction } from '../../../entities/admin/AuditLog.entity';
import { TRPCError } from '@trpc/server';
import {
  generateJoinCode,
  generateInviteToken,
  hashToken,
  isValidJoinCode,
  isValidInviteToken,
} from '../../utils/invite-tokens';
import { getAvatarUrl } from '../../utils/avatar';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { uploadImage } from '../../storage';
import { NotificationService } from '../../services/notification.service';
import { sendGroupInviteEmail } from '../../email/templates/group-invite-email';
import { parseBase64Image } from '../../utils/image';
import { getExpiryDate, EXPIRY_DURATIONS } from '../../utils/date';
import { getPossessive } from '../../utils/wishlist-name';
import { normalizeEmail } from '../../utils/email';
import { generateSupportCode } from '../../utils/privacy';
import { buildEffectiveUserDisplayDTO } from '../../services/user-display.service';

export const groupRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const memberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group', 'group.superAdmin'] });

    if (memberships.length === 0) {
      return [];
    }

    // Extract all group IDs for batch queries
    const groupIds = memberships.map((m) => m.group.id);

    // Batch query 1: Get member counts and member data for all groups at once
    const allMemberships = await ctx.em.find(
      GroupMembership,
      { group: { id: { $in: groupIds } } },
      { populate: ['user'] }
    );
    const memberCountByGroup = new Map<string, number>();
    const membersByGroup = new Map<
      string,
      Array<{
        id: string;
        displayName: string | null;
        avatarUrl: string | null;
        perGroupDisplayName: string | null;
        perGroupAvatarUrl: string | null;
      }>
    >();
    for (const m of allMemberships) {
      const groupId = m.group.id;
      const count = memberCountByGroup.get(groupId) || 0;
      memberCountByGroup.set(groupId, count + 1);

      // Build member array for avatar stack
      const members = membersByGroup.get(groupId) || [];
      members.push({
        id: m.user.id,
        displayName: m.user.displayName,
        avatarUrl: m.user.customAvatarUrl || m.user.generatedAvatarUrl || null,
        perGroupDisplayName: m.perGroupDisplayName || null,
        perGroupAvatarUrl: m.perGroupAvatarUrl || null,
      });
      membersByGroup.set(groupId, members);
    }

    // Batch query 2: Get all active events for all groups at once
    const allActiveEvents = await ctx.em.find(Event, {
      group: { id: { $in: groupIds } },
      isActive: true,
    });
    const activeEventsByGroup = new Map<string, Event[]>();
    const activeEventCountByGroup = new Map<string, number>();
    for (const event of allActiveEvents) {
      const groupId = event.group.id;
      const events = activeEventsByGroup.get(groupId) || [];
      events.push(event);
      activeEventsByGroup.set(groupId, events);
      activeEventCountByGroup.set(groupId, events.length);
    }

    // Batch query 3: Get wishlist counts for all active events at once
    const allActiveEventIds = allActiveEvents.map((e) => e.id);
    const listCountByGroup = new Map<string, number>();
    if (allActiveEventIds.length > 0) {
      const allWishlists = await ctx.em.find(Wishlist, {
        event: { id: { $in: allActiveEventIds } },
        type: WishlistType.EVENT,
      });
      // Map wishlists back to their groups via events
      const eventToGroupMap = new Map<string, string>();
      for (const event of allActiveEvents) {
        eventToGroupMap.set(event.id, event.group.id);
      }
      for (const wishlist of allWishlists) {
        const eventId = wishlist.event?.id;
        if (eventId) {
          const groupId = eventToGroupMap.get(eventId);
          if (groupId) {
            const count = listCountByGroup.get(groupId) || 0;
            listCountByGroup.set(groupId, count + 1);
          }
        }
      }
    }

    // Build results using pre-computed maps (O(1) lookups instead of O(n) queries)
    const results = memberships.map((m) => {
      const groupId = m.group.id;
      return {
        group: m.group,
        role: m.role,
        membership: m,
        isSuperAdmin: m.group.superAdmin.id === user.id,
        members: membersByGroup.get(groupId) || [],
        stats: {
          memberCount: memberCountByGroup.get(groupId) || 0,
          activeEventCount: activeEventCountByGroup.get(groupId) || 0,
          listCount: listCountByGroup.get(groupId) || 0,
        },
      };
    });

    return results;
  }),

  getById: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const group = await ctx.em.findOne(Group, { id: input.id }, { populate: ['superAdmin'] });
    if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

    // Verify requesting user is a member of this group
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

    const membership = await ctx.em.findOne(GroupMembership, { user, group });
    if (!membership) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You must be a member of this group to view it',
      });
    }

    return group;
  }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = new Group(input.name, user);
      if (input.description) group.description = input.description;

      const membership = new GroupMembership(user, group, GroupRole.ADMIN);

      await ctx.em.persistAndFlush([group, membership]);
      return group;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().max(100).optional(),
        description: z.string().max(500).optional(),
        avatarUrl: z.string().max(500).optional(),
        bannerUrl: z.string().max(500).optional(),
        settings: z
          .object({
            enableBirthdays: z.boolean().optional(),
            dibsLockoutDays: z.number().min(0).max(365).optional(),
            groupDibsEnabled: z.boolean().optional(),
            groupDibsMinPrice: z.number().min(0).max(10000).optional(),
            allowMemberInvites: z.boolean().optional(),
            allowMemberEventCreation: z.boolean().optional(),
            enableSpendingRatioBar: z.boolean().optional(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.em.findOne(Group, { id: input.id }, { populate: ['superAdmin'] });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN' });

      // Sensitive settings require SUPER_ADMIN
      const isSuperAdmin = group.superAdmin.id === user.id;
      const sensitiveSettings = ['dibsLockoutDays', 'groupDibsMinPrice', 'allowMemberInvites'];

      if (input.settings) {
        const hasSensitiveChange = sensitiveSettings.some(
          (key) => input.settings && key in input.settings && input.settings[key as keyof typeof input.settings] !== undefined
        );

        if (hasSensitiveChange && !isSuperAdmin) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Only the group owner can modify these settings',
          });
        }
      }

      if (input.name) group.name = input.name;
      if (input.description !== undefined) group.description = input.description;
      if (input.avatarUrl) group.avatarUrl = input.avatarUrl;
      if (input.bannerUrl) group.bannerUrl = input.bannerUrl;
      if (input.settings) group.settings = { ...group.settings, ...input.settings };

      await ctx.em.persistAndFlush(group);
      return group;
    }),

  addMember: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        userEmail: z.string().email(),
        role: z.enum(['ADMIN', 'MEMBER']).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if requesting user is an admin of the group
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership)
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can add members' });

      // Find or create the user being added
      const newUser = await ctx.em.findOne(User, { email: input.userEmail });
      if (!newUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      // Check if user is already a member
      const existingMembership = await ctx.em.findOne(GroupMembership, {
        user: newUser,
        group,
      });

      if (existingMembership) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User is already a member of this group',
        });
      }

      // Create membership
      const role = input.role === 'ADMIN' ? GroupRole.ADMIN : GroupRole.MEMBER;
      const membership = new GroupMembership(newUser, group, role);

      // Get all active events for this group
      const activeEvents = await ctx.em.find(Event, {
        group: { id: input.groupId },
        isActive: true,
      });

      // Create or reactivate wishlists for all active events
      const wishlists: Wishlist[] = [];

      if (activeEvents.length > 0) {
        // Batch fetch all existing wishlists for this user and these events (fixes N+1)
        const eventIds = activeEvents.map(e => e.id);
        const existingWishlists = await ctx.em.find(Wishlist, {
          owner: newUser,
          event: { id: { $in: eventIds } },
          type: WishlistType.EVENT,
        });
        const wishlistByEventId = new Map(
          existingWishlists.map(w => [w.event!.id, w])
        );

        for (const event of activeEvents) {
          const existingWishlist = wishlistByEventId.get(event.id);

          if (existingWishlist) {
            // Reactivate the archived wishlist
            if (existingWishlist.status === WishlistStatus.ARCHIVED) {
              existingWishlist.status = WishlistStatus.ACTIVE;
              existingWishlist.archivedAt = undefined;
              wishlists.push(existingWishlist);
            }
            // If it's already active, don't add to wishlists array (no change needed)
          } else {
            // Create new wishlist only if one doesn't exist
            const wishlist = new Wishlist(newUser, WishlistType.EVENT, event.name);
            wishlist.event = event;
            wishlists.push(wishlist);
          }
        }
      }

      await ctx.em.persistAndFlush([membership, ...wishlists]);
      return { membership, wishlistsCreated: wishlists.length };
    }),

  removeMember: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check if requesting user is an admin of the group
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(
        Group,
        { id: input.groupId },
        { populate: ['superAdmin'] }
      );
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership)
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can remove members' });

      // Check if trying to remove the super admin
      if (group.superAdmin.id === input.userId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot remove the Super Admin' });
      }

      const membership = await ctx.em.findOne(GroupMembership, {
        user: { id: input.userId },
        group,
      });

      if (!membership) throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership not found' });

      // Authorization check: Super admins can remove admins, admins can only remove members
      const isSuperAdmin = group.superAdmin.id === requestingUser.id;
      const isRemovingAdmin = membership.role === GroupRole.ADMIN;

      if (isRemovingAdmin && !isSuperAdmin) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the Super Admin can remove other admins'
        });
      }

      // Archive the user's event wishlists (as per requirements)
      const userWishlists = await ctx.em.find(Wishlist, {
        owner: { id: input.userId },
        event: { group: { id: input.groupId } },
        type: WishlistType.EVENT,
      });

      for (const wishlist of userWishlists) {
        wishlist.status = WishlistStatus.ARCHIVED;
        wishlist.archivedAt = new Date();
      }

      await ctx.em.removeAndFlush(membership);
      await ctx.em.persistAndFlush(userWishlists);

      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.em.findOne(Group, { id: input.id }, { populate: ['superAdmin'] });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only super admin can delete
      if (group.superAdmin.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // Get all members before deletion to notify them
      const memberships = await ctx.em.find(GroupMembership, { group });
      const memberUserIds = memberships
        .map((m) => m.user.id)
        .filter((id) => id !== user.id); // Don't notify the super admin who is deleting

      const groupName = group.name;
      const adminName = user.displayName;

      await ctx.em.removeAndFlush(group);

      // Notify all members that the group was disbanded (after deletion to avoid FK issues)
      if (memberUserIds.length > 0) {
        await NotificationService.notifyGroupDisbanded(ctx.em, memberUserIds, groupName, adminName);
      }

      return { success: true };
    }),

  updateMyGroupProfile: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        displayName: z.string().optional().nullable(),
        avatarUrl: z.string().url().optional().nullable().or(z.literal('')),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: input.groupId },
        user,
      });

      if (!membership) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership not found' });
      }

      // Update per-group identity (treat empty strings as undefined)
      membership.perGroupDisplayName = input.displayName || undefined;
      membership.perGroupAvatarUrl = input.avatarUrl || undefined;

      await ctx.em.persistAndFlush(membership);
      return membership;
    }),

  getMyMembership: protectedProcedure
    .input(z.object({ groupId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const membership = await ctx.em.findOne(
        GroupMembership,
        { group: { id: input.groupId }, user },
        { populate: ['user', 'group'] }
      );

      if (!membership) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership not found' });
      }

      return membership;
    }),

  uploadGroupAvatar: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
        cropArea: z
          .object({
            x: z.number(),
            y: z.number(),
            width: z.number(),
            height: z.number(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can update group avatar' });

      // Convert base64 to buffer
      const base64Data = parseBase64Image(input.imageData);
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload cropped version for group avatar
      const croppedUploaded = await uploadImage(buffer, 'avatar', input.filename, input.cropArea);

      // Update group's avatar URL
      group.avatarUrl = croppedUploaded.url;
      await ctx.em.persistAndFlush(group);

      return { url: croppedUploaded.url };
    }),

  uploadPerGroupAvatar: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
        cropArea: z
          .object({
            x: z.number(),
            y: z.number(),
            width: z.number(),
            height: z.number(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: input.groupId },
        user,
      });

      if (!membership) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership not found' });
      }

      // Convert base64 to buffer
      const base64Data = parseBase64Image(input.imageData);
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload cropped version for per-group avatar
      const croppedUploaded = await uploadImage(buffer, 'avatar', input.filename, input.cropArea);

      // Update membership's per-group avatar URL
      membership.perGroupAvatarUrl = croppedUploaded.url;
      await ctx.em.persistAndFlush(membership);

      return { url: croppedUploaded.url };
    }),

  // ========== INVITE GENERATION (ADMIN ONLY) ==========

  generateJoinCode: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if user is admin of this group
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can generate join codes' });
      }

      // Generate 8-char code (plaintext) and store it directly
      const plainCode = generateJoinCode();

      // Create GroupInvite (type: CODE, expires in 30 days, unlimited uses)
      // For CODE type, store plaintext directly in token field
      const expiresAt = getExpiryDate(EXPIRY_DURATIONS.INVITE);
      const invite = new GroupInvite(group, plainCode, InviteType.CODE, user, expiresAt);

      await ctx.em.persistAndFlush(invite);

      return { code: plainCode, expiresAt };
    }),

  generateInviteLink: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if user is admin
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can generate invite links',
        });
      }

      // Generate secure token (plaintext) and store it directly
      const plainToken = generateInviteToken();

      // Create GroupInvite (type: LINK, expires in 30 days, unlimited uses)
      // For LINK type, store plaintext token directly (same as CODE)
      const expiresAt = getExpiryDate(EXPIRY_DURATIONS.INVITE);
      const invite = new GroupInvite(group, plainToken, InviteType.LINK, user, expiresAt);

      await ctx.em.persistAndFlush(invite);

      // Return full URL with plaintext token
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const inviteUrl = `${baseUrl}/invite?token=${plainToken}`;

      return { url: inviteUrl, token: plainToken, expiresAt };
    }),

  // ========== INVITE MANAGEMENT (ADMIN ONLY) ==========

  listActiveInvites: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can view invites' });
      }

      // Return active invites (populate createdBy user)
      const invites = await ctx.em.find(
        GroupInvite,
        { group, isActive: true },
        { populate: ['createdBy'], orderBy: { createdAt: 'DESC' } }
      );

      // Return invite details including code for CODE type invites (stored as plaintext)
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

      return invites.map((invite) => ({
        id: invite.id,
        type: invite.type,
        code: invite.type === InviteType.CODE ? invite.token : undefined,
        url: invite.type === InviteType.LINK ? `${baseUrl}/invite?token=${invite.token}` : undefined,
        emailInvitedUser: invite.type === InviteType.EMAIL ? invite.emailInvitedUser : undefined,
        isActive: invite.isActive,
        createdBy: {
          id: invite.createdBy.id,
          displayName: invite.createdBy.displayName,
          email: invite.createdBy.email,
        },
        usedCount: invite.usedCount,
        maxUses: invite.maxUses,
        expiresAt: invite.expiresAt,
        createdAt: invite.createdAt,
        lastUsedAt: invite.lastUsedAt,
        lastSentAt: invite.lastSentAt,
      }));
    }),

  disableInvite: protectedProcedure
    .input(z.object({ inviteId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const invite = await ctx.em.findOne(
        GroupInvite,
        { id: input.inviteId },
        { populate: ['group'] }
      );
      if (!invite) throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group: invite.group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can disable invites' });
      }

      // Set isActive = false
      invite.isActive = false;
      await ctx.em.persistAndFlush(invite);

      return { success: true };
    }),

  regenerateJoinCode: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can regenerate join codes',
        });
      }

      // Disable all existing CODE type invites for this group
      const existingCodes = await ctx.em.find(GroupInvite, {
        group,
        type: InviteType.CODE,
        isActive: true,
      });

      for (const code of existingCodes) {
        code.isActive = false;
      }

      // Generate new code and store plaintext
      const plainCode = generateJoinCode();
      const expiresAt = getExpiryDate(EXPIRY_DURATIONS.INVITE);
      const newInvite = new GroupInvite(group, plainCode, InviteType.CODE, user, expiresAt);

      await ctx.em.persistAndFlush([...existingCodes, newInvite]);

      return { code: plainCode, expiresAt };
    }),

  // ========== EMAIL INVITES ==========

  sendEmailInvite: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        email: z.string().email(),
        suggestedDisplayName: z.string().min(1).max(50),
        createWishlists: z
          .array(
            z.object({
              type: z.enum(['BIRTHDAY', 'CUSTOM', 'EVENT']),
              name: z.string().min(1).max(100),
              description: z.string().max(500).optional(),
              eventId: z.string().uuid().optional(),
            })
          )
          .max(3)
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if user is admin
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can send email invites' });
      }

      // Batch check: existing user, their membership, and existing invite (fixes 3 sequential queries)
      const [existingUser, existingInvite] = await Promise.all([
        ctx.em.findOne(User, { email: input.email }),
        ctx.em.findOne(GroupInvite, {
          group,
          type: InviteType.EMAIL,
          emailInvitedUser: input.email,
          isActive: true,
          expiresAt: { $gt: new Date() },
        }),
      ]);

      // Check if user exists and is already a member
      if (existingUser) {
        const existingMembership = await ctx.em.findOne(GroupMembership, {
          user: existingUser,
          group,
        });

        if (existingMembership) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'This user is already a member of the group',
          });
        }
      }

      // Check for existing active invite
      if (existingInvite) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'An active invitation already exists for this email',
        });
      }

      // Generate invite token
      const plainToken = generateInviteToken();
      const expiresAt = getExpiryDate(EXPIRY_DURATIONS.INVITE); // 30 days

      // Create EMAIL type invite
      const invite = new GroupInvite(group, plainToken, InviteType.EMAIL, user, expiresAt);
      invite.emailInvitedUser = input.email;
      invite.maxUses = 1; // Email invites are single-use
      invite.lastSentAt = new Date();
      invite.suggestedDisplayName = input.suggestedDisplayName;

      await ctx.em.persistAndFlush(invite);

      // Create placeholder user if they don't exist yet
      let placeholderUser = existingUser;
      if (!existingUser) {
        const { Event, EventMembershipMode } = await import('../../../entities/event/Event.entity');
        const { Wishlist, WishlistType } = await import('../../../entities/wishlist/Wishlist.entity');

        // Create placeholder user with suggested display name or email prefix
        const displayName = input.suggestedDisplayName || input.email.split('@')[0];
        // Use a default birth date (Jan 1, 2000) for placeholder users
        const defaultBirthDate = new Date('2000-01-01');

        placeholderUser = new User(normalizeEmail(input.email), displayName, defaultBirthDate);
        placeholderUser.isPlaceholder = true;
        placeholderUser.placeholderCreatedAt = new Date();
        placeholderUser.shippingAddress = { encrypted: '' }; // Empty shipping address

        ctx.em.persist(placeholderUser);
        await ctx.em.flush();

        // Add placeholder user as a group member
        const membership = new GroupMembership(placeholderUser, group, GroupRole.MEMBER);
        ctx.em.persist(membership);

        // Create wishlists for all active ALL_MEMBERS events
        const activeEvents = await ctx.em.find(Event, {
          group,
          isActive: true,
          membershipMode: EventMembershipMode.ALL_MEMBERS,
        });

        for (const event of activeEvents) {
          const wishlist = new Wishlist(placeholderUser, WishlistType.EVENT, event.name);
          wishlist.event = event;
          ctx.em.persist(wishlist);
        }

        await ctx.em.flush();
      }

      // Send the invitation email
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const inviteUrl = `${baseUrl}/invite?token=${plainToken}`;

      try {
        await sendGroupInviteEmail({
          to: input.email,
          inviterName: user.displayName,
          groupName: group.name,
          inviteUrl,
        });
      } catch (error) {
        console.error('Failed to send email invite:', error);
        // Don't fail the mutation, the invite is created and user can still use the link
      }

      // If the invited user already has an account, also create an in-app notification
      if (existingUser) {
        await NotificationService.notifyGroupInvite(
          ctx.em,
          existingUser.id,
          group.name,
          user.displayName,
          group.id
        );
      }

      return { success: true, inviteId: invite.id };
    }),

  resendEmailInvite: protectedProcedure
    .input(z.object({ inviteId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const invite = await ctx.em.findOne(
        GroupInvite,
        { id: input.inviteId },
        { populate: ['group', 'createdBy'] }
      );

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      // Check it's an email invite
      if (invite.type !== InviteType.EMAIL || !invite.emailInvitedUser) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Can only resend email invites' });
      }

      // Check invite is still active
      if (!invite.isActive || invite.expiresAt < new Date()) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has expired' });
      }

      // Check admin or member with invite permission
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group: invite.group,
      });

      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not a member of this group' });
      }

      const isAdmin = membership.role === GroupRole.ADMIN;
      const canInvite = isAdmin || invite.group.settings?.allowMemberInvites === true;

      if (!canInvite) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have permission to resend invites' });
      }

      // Check rate limit: once per hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      if (invite.lastSentAt && invite.lastSentAt > oneHourAgo) {
        const minutesRemaining = Math.ceil((invite.lastSentAt.getTime() + 60 * 60 * 1000 - Date.now()) / (60 * 1000));
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Please wait ${minutesRemaining} minute${minutesRemaining === 1 ? '' : 's'} before resending this invite`,
        });
      }

      // Send the invitation email
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      const inviteUrl = `${baseUrl}/invite?token=${invite.token}`;

      try {
        await sendGroupInviteEmail({
          to: invite.emailInvitedUser,
          inviterName: user.displayName, // Use current user as resender
          groupName: invite.group.name,
          inviteUrl,
        });

        // Update lastSentAt
        invite.lastSentAt = new Date();
        await ctx.em.persistAndFlush(invite);
      } catch (error) {
        console.error('Failed to resend email invite:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to send email. Please try again later.',
        });
      }

      // If the invited user already has an account, also create an in-app notification
      const existingUser = await ctx.em.findOne(User, { email: invite.emailInvitedUser });
      if (existingUser) {
        await NotificationService.notifyGroupInvite(
          ctx.em,
          existingUser.id,
          invite.group.name,
          user.displayName,
          invite.group.id
        );
      }

      return { success: true };
    }),

  cancelEmailInvite: protectedProcedure
    .input(z.object({ inviteId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const invite = await ctx.em.findOne(
        GroupInvite,
        { id: input.inviteId },
        { populate: ['group'] }
      );

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      if (invite.type !== InviteType.EMAIL) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Can only cancel email invites' });
      }

      // Check admin permission
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group: invite.group,
        role: GroupRole.ADMIN,
      });

      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can cancel invites' });
      }

      // Deactivate the invite
      invite.isActive = false;

      // Orphan any pending wishlists
      if (invite.hasPendingWishlists) {
        const { PendingWishlist, PendingWishlistStatus } = await import(
          '../../../entities/wishlist/PendingWishlist.entity'
        );

        const pendingWishlists = await ctx.em.find(PendingWishlist, {
          invite,
          status: PendingWishlistStatus.PENDING,
        });

        for (const pending of pendingWishlists) {
          pending.status = PendingWishlistStatus.ORPHANED;
          pending.orphanedAt = new Date();
        }
      }

      await ctx.em.flush();

      return { success: true };
    }),

  listPendingInvitesForUser: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

    // Find all active EMAIL type invites for this user's email
    const invites = await ctx.em.find(
      GroupInvite,
      {
        type: InviteType.EMAIL,
        emailInvitedUser: user.email,
        isActive: true,
        expiresAt: { $gt: new Date() },
      },
      { populate: ['group', 'createdBy'], orderBy: { createdAt: 'DESC' } }
    );

    return invites.map((invite) => ({
      id: invite.id,
      groupId: invite.group.id,
      groupName: invite.group.name,
      groupAvatar: invite.group.avatarUrl,
      invitedBy: invite.createdBy.displayName,
      invitedAt: invite.createdAt,
      expiresAt: invite.expiresAt,
    }));
  }),

  acceptEmailInvite: protectedProcedure
    .input(z.object({ inviteId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const invite = await ctx.em.findOne(
        GroupInvite,
        { id: input.inviteId },
        { populate: ['group'] }
      );

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      // Verify this invite is for this user
      if (invite.emailInvitedUser && normalizeEmail(invite.emailInvitedUser) !== normalizeEmail(user.email)) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'This invite is not for you' });
      }

      // Verify invite is still valid
      if (!invite.isActive || invite.expiresAt < new Date()) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has expired' });
      }

      // Check if user is already a member
      const existingMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group: invite.group,
      });

      if (existingMembership) {
        // Mark invite as used and return success
        invite.isActive = false;
        invite.usedCount += 1;
        invite.lastUsedAt = new Date();
        await ctx.em.persistAndFlush(invite);

        return {
          success: true,
          alreadyMember: true,
          group: invite.group,
        };
      }

      // Check user not blocked
      const blockRecord = await ctx.em.findOne(GroupBlock, {
        group: invite.group,
        blockedUser: user,
      });

      if (blockRecord) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not allowed to join this group',
        });
      }

      // Check group member limit
      const maxMembers = invite.group.settings.maxMembers || 50;
      const currentMemberCount = await ctx.em.count(GroupMembership, { group: invite.group });

      if (currentMemberCount >= maxMembers) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This group has reached its maximum member limit',
        });
      }

      // Check user's group limit
      const userGroupCount = await ctx.em.count(GroupMembership, { user });
      if (userGroupCount >= 10) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You have reached the maximum number of groups (10)',
        });
      }

      // Create membership
      const membership = new GroupMembership(user, invite.group, GroupRole.MEMBER);

      // Get active events and create wishlists
      const activeEvents = await ctx.em.find(Event, {
        group: invite.group,
        isActive: true,
        membershipMode: EventMembershipMode.ALL_MEMBERS,
      });

      const wishlists: Wishlist[] = [];

      if (activeEvents.length > 0) {
        // Batch fetch all existing wishlists for this user and these events (fixes N+1)
        const eventIds = activeEvents.map(e => e.id);
        const existingWishlists = await ctx.em.find(Wishlist, {
          owner: user,
          event: { id: { $in: eventIds } },
          type: WishlistType.EVENT,
        });
        const wishlistByEventId = new Map(
          existingWishlists.map(w => [w.event!.id, w])
        );

        for (const event of activeEvents) {
          const existingWishlist = wishlistByEventId.get(event.id);

          if (existingWishlist) {
            if (existingWishlist.status === WishlistStatus.ARCHIVED) {
              existingWishlist.status = WishlistStatus.ACTIVE;
              existingWishlist.archivedAt = undefined;
              wishlists.push(existingWishlist);
            }
          } else {
            const wishlist = new Wishlist(user, WishlistType.EVENT, event.name);
            wishlist.event = event;
            wishlists.push(wishlist);
          }
        }
      }

      // Mark invite as used
      invite.isActive = false;
      invite.usedCount += 1;
      invite.lastUsedAt = new Date();

      // Clear all other active invites for this user related to this group
      const otherPendingInvites = await ctx.em.find(GroupInvite, {
        group: invite.group,
        emailInvitedUser: normalizeEmail(user.email),
        isActive: true,
        id: { $ne: invite.id },
      });
      for (const pendingInvite of otherPendingInvites) {
        pendingInvite.isActive = false;
      }

      await ctx.em.persistAndFlush([membership, invite, ...wishlists, ...otherPendingInvites]);

      // Notify group admins
      const adminMemberships = await ctx.em.find(GroupMembership, {
        group: invite.group,
        role: GroupRole.ADMIN,
      });
      const adminUserIds = adminMemberships
        .map((m) => m.user.id)
        .filter((id) => id !== user.id);

      if (adminUserIds.length > 0) {
        await NotificationService.notifyNewMemberJoined(
          ctx.em,
          adminUserIds,
          user.displayName,
          invite.group.name,
          invite.group.id
        );
      }

      return {
        success: true,
        alreadyMember: false,
        group: invite.group,
        wishlistsCreated: wishlists.length,
      };
    }),

  declineEmailInvite: protectedProcedure
    .input(z.object({ inviteId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const invite = await ctx.em.findOne(GroupInvite, { id: input.inviteId });

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      // Verify this invite is for this user
      if (invite.emailInvitedUser && normalizeEmail(invite.emailInvitedUser) !== normalizeEmail(user.email)) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'This invite is not for you' });
      }

      // Mark as inactive (declined)
      invite.isActive = false;
      await ctx.em.persistAndFlush(invite);

      return { success: true };
    }),

  // ========== JOINING GROUPS (PUBLIC) ==========

  joinGroup: protectedProcedure
    .input(
      z.object({
        code: z.string().optional(),
        token: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      // Validate exactly one of code or token provided
      if ((!input.code && !input.token) || (input.code && input.token)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Must provide either code or token, but not both',
        });
      }

      let tokenValue: string;
      let expectedTypes: InviteType[];

      if (input.code) {
        if (!isValidJoinCode(input.code)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid join code format' });
        }
        // For CODE type, token is stored as plaintext
        tokenValue = input.code;
        expectedTypes = [InviteType.CODE];
      } else {
        if (!input.token) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Token is required' });
        }
        if (!isValidInviteToken(input.token)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid invite token format' });
        }
        // For token-based invites, accept both LINK and EMAIL types
        // EMAIL types will be verified against the user's email below
        tokenValue = input.token;
        expectedTypes = [InviteType.LINK, InviteType.EMAIL];
      }

      // Find matching active invite (not expired)
      const invite = await ctx.em.findOne(
        GroupInvite,
        {
          token: tokenValue,
          type: { $in: expectedTypes },
          isActive: true,
          expiresAt: { $gt: new Date() },
        },
        { populate: ['group'] }
      );

      if (!invite) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Invalid or expired invite',
        });
      }

      // For EMAIL-type invites, verify the user's email matches the invited email
      if (invite.type === InviteType.EMAIL) {
        if (!invite.emailInvitedUser) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Invalid invite configuration',
          });
        }
        if (normalizeEmail(invite.emailInvitedUser) !== normalizeEmail(user.email)) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'This invite was sent to a different email address',
          });
        }
      }

      // Check if maxUses reached
      if (
        invite.maxUses !== null &&
        invite.maxUses !== undefined &&
        invite.usedCount >= invite.maxUses
      ) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This invite has reached its maximum uses',
        });
      }

      // Check user not already member
      const existingMembership = await ctx.em.findOne(GroupMembership, {
        user,
        group: invite.group,
      });

      if (existingMembership) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You are already a member of this group',
        });
      }

      // Check user not blocked (GroupBlock)
      const blockRecord = await ctx.em.findOne(GroupBlock, {
        group: invite.group,
        blockedUser: user,
      });

      if (blockRecord) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You are not allowed to join this group',
        });
      }

      // Validate group member limit (settings.maxMembers || 50)
      const maxMembers = invite.group.settings.maxMembers || 50;
      const currentMemberCount = await ctx.em.count(GroupMembership, {
        group: invite.group,
      });

      if (currentMemberCount >= maxMembers) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This group has reached its maximum member limit',
        });
      }

      // Validate user membership limit (count user's groups <= 10)
      const userGroupCount = await ctx.em.count(GroupMembership, { user });
      if (userGroupCount >= 10) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You have reached the maximum number of groups (10)',
        });
      }

      // Create GroupMembership (role: MEMBER)
      const membership = new GroupMembership(user, invite.group, GroupRole.MEMBER);

      // Get all active events for this group with ALL_MEMBERS membership mode
      const activeEvents = await ctx.em.find(Event, {
        group: invite.group,
        isActive: true,
        membershipMode: EventMembershipMode.ALL_MEMBERS,
      });

      // Create or reactivate wishlists for all active events with ALL_MEMBERS mode
      const wishlists: Wishlist[] = [];

      if (activeEvents.length > 0) {
        // Batch fetch all existing wishlists for this user and these events (fixes N+1)
        const eventIds = activeEvents.map(e => e.id);
        const existingWishlists = await ctx.em.find(Wishlist, {
          owner: user,
          event: { id: { $in: eventIds } },
          type: WishlistType.EVENT,
        });
        const wishlistByEventId = new Map(
          existingWishlists.map(w => [w.event!.id, w])
        );

        for (const event of activeEvents) {
          const existingWishlist = wishlistByEventId.get(event.id);

          if (existingWishlist) {
            // Reactivate the archived wishlist
            if (existingWishlist.status === WishlistStatus.ARCHIVED) {
              existingWishlist.status = WishlistStatus.ACTIVE;
              existingWishlist.archivedAt = undefined;
              wishlists.push(existingWishlist);
            }
            // If it's already active, don't add to wishlists array (no change needed)
          } else {
            // Create new wishlist only if one doesn't exist
            const wishlist = new Wishlist(user, WishlistType.EVENT, event.name);
            wishlist.event = event;
            wishlists.push(wishlist);
          }
        }
      }

      // Increment invite.usedCount
      invite.usedCount += 1;

      // Update lastUsedAt
      invite.lastUsedAt = new Date();

      // EMAIL-type invites are single-use, mark as inactive
      if (invite.type === InviteType.EMAIL) {
        invite.isActive = false;
      }

      // Clear all active invites for this user related to this group
      // This includes any pending email invites they may have received
      const pendingInvites = await ctx.em.find(GroupInvite, {
        group: invite.group,
        emailInvitedUser: normalizeEmail(user.email),
        isActive: true,
        id: { $ne: invite.id }, // Exclude the current invite (already handled above)
      });
      for (const pendingInvite of pendingInvites) {
        pendingInvite.isActive = false;
      }

      await ctx.em.persistAndFlush([membership, invite, ...wishlists, ...pendingInvites]);

      // Send notification to group admins about the new member
      const adminMemberships = await ctx.em.find(GroupMembership, {
        group: invite.group,
        role: GroupRole.ADMIN,
      });
      const adminUserIds = adminMemberships
        .map((m) => m.user.id)
        .filter((id) => id !== user.id); // Don't notify the user who just joined

      if (adminUserIds.length > 0) {
        await NotificationService.notifyNewMemberJoined(
          ctx.em,
          adminUserIds,
          user.displayName,
          invite.group.name,
          invite.group.id
        );
      }

      // Return group details
      return {
        group: invite.group,
        membership,
        wishlistsCreated: wishlists.length,
      };
    }),

  // ========== MEMBER BLOCKING (ADMIN ONLY) ==========

  blockMember: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        userId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(
        Group,
        { id: input.groupId },
        { populate: ['superAdmin'] }
      );
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can block members' });
      }

      // Check if trying to block the super admin
      if (group.superAdmin.id === input.userId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot block the Super Admin' });
      }

      const userToBlock = await ctx.em.findOne(User, { id: input.userId });
      if (!userToBlock)
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User to block not found' });

      // Check if user is already blocked
      const existingBlock = await ctx.em.findOne(GroupBlock, {
        group,
        blockedUser: userToBlock,
      });

      if (existingBlock) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User is already blocked' });
      }

      // Remove GroupMembership if exists
      const membership = await ctx.em.findOne(GroupMembership, {
        user: userToBlock,
        group,
      });

      if (membership) {
        // Archive the user's event wishlists
        const userWishlists = await ctx.em.find(Wishlist, {
          owner: userToBlock,
          event: { group },
          type: WishlistType.EVENT,
        });

        for (const wishlist of userWishlists) {
          wishlist.status = WishlistStatus.ARCHIVED;
          wishlist.archivedAt = new Date();
        }

        await ctx.em.remove(membership);
        await ctx.em.persistAndFlush(userWishlists);
      }

      // Create GroupBlock record
      const blockRecord = new GroupBlock(group, userToBlock, requestingUser);
      await ctx.em.persistAndFlush(blockRecord);

      return { success: true };
    }),

  unblockMember: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        userId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can unblock members' });
      }

      const userToUnblock = await ctx.em.findOne(User, { id: input.userId });
      if (!userToUnblock) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      // Delete GroupBlock record
      const blockRecord = await ctx.em.findOne(GroupBlock, {
        group,
        blockedUser: userToUnblock,
      });

      if (!blockRecord) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Block record not found' });
      }

      await ctx.em.removeAndFlush(blockRecord);

      return { success: true };
    }),

  listBlockedMembers: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check admin permission
      const adminMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!adminMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can view blocked members' });
      }

      // Return blocked users with blockedBy and createdAt
      const blocks = await ctx.em.find(
        GroupBlock,
        { group },
        { populate: ['blockedUser', 'blockedBy'], orderBy: { createdAt: 'DESC' } }
      );

      return blocks.map((block) => ({
        id: block.id,
        blockedUser: {
          id: block.blockedUser.id,
          displayName: block.blockedUser.displayName,
          email: block.blockedUser.email,
        },
        blockedBy: {
          id: block.blockedBy.id,
          displayName: block.blockedBy.displayName,
          email: block.blockedBy.email,
        },
        createdAt: block.createdAt,
      }));
    }),

  // ========== MEMBER MANAGEMENT ==========

  listMembers: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(
        Group,
        { id: input.groupId },
        { populate: ['superAdmin'] }
      );
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if requesting user is a member of the group
      const requestingMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
      });

      if (!requestingMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You must be a member to view members' });
      }

      const shareBirthdays = !!group.settings?.enableBirthdays;

      // Get all memberships for this group
      const memberships = await ctx.em.find(
        GroupMembership,
        { group },
        { populate: ['user'], orderBy: { joinedAt: 'ASC' } }
      );

      // If birthdays are enabled, fetch birthday wishlists for all members
      let birthdayWishlistMap = new Map<string, string>();
      if (shareBirthdays) {
        const memberUserIds = memberships.map((m) => m.user.id);
        const birthdayWishlists = await ctx.em.find(Wishlist, {
          owner: { id: { $in: memberUserIds } },
          type: WishlistType.BIRTHDAY,
        });
        for (const wishlist of birthdayWishlists) {
          birthdayWishlistMap.set(wishlist.owner.id, wishlist.id);
        }
      }

      return memberships.map((membership) => {
        // Get effective display for this user in this group context
        const userDisplay = buildEffectiveUserDisplayDTO(membership.user, membership);

        return {
          id: membership.id,
          user: {
            ...userDisplay,
            birthDate: shareBirthdays ? membership.user.birthDate : undefined,
            showAge: shareBirthdays ? membership.user.showAge : undefined,
            birthdayWishlistId: shareBirthdays ? birthdayWishlistMap.get(membership.user.id) : undefined,
            // IMPORTANT: Do NOT expose email to other group members for privacy
            // Only expose to the requesting user if it's their own membership
            ...(membership.user.id === requestingUser.id && { email: membership.user.email }),
          },
          role: membership.role,
          joinedAt: membership.joinedAt,
          isSuperAdmin: membership.user.id === group.superAdmin.id,
        };
      });
    }),

  updateMemberRole: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        membershipId: z.string().uuid(),
        role: z.enum(['ADMIN', 'MEMBER']),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(
        Group,
        { id: input.groupId },
        { populate: ['superAdmin'] }
      );
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if requesting user is an admin
      const requestingMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
        role: GroupRole.ADMIN,
      });

      if (!requestingMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can change member roles' });
      }

      // Get the membership to update
      const membership = await ctx.em.findOne(
        GroupMembership,
        { id: input.membershipId, group },
        { populate: ['user'] }
      );

      if (!membership) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Membership not found' });
      }

      // Cannot change the Super Admin's role
      if (membership.user.id === group.superAdmin.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot change the Super Admin role',
        });
      }

      // Update the role
      const previousRole = membership.role;
      membership.role = input.role === 'ADMIN' ? GroupRole.ADMIN : GroupRole.MEMBER;

      await ctx.em.persistAndFlush(membership);

      // Notify user if they were promoted to admin
      if (previousRole === GroupRole.MEMBER && membership.role === GroupRole.ADMIN) {
        await NotificationService.notifySuperAdminAssigned(
          ctx.em,
          membership.user.id,
          group.name,
          group.id,
          requestingUser.displayName
        );
      }

      return { success: true, membership };
    }),

  leaveGroup: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(
        Group,
        { id: input.groupId },
        { populate: ['superAdmin'] }
      );
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      const membership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
      });

      if (!membership) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'You are not a member of this group' });
      }

      // Count current members
      const memberCount = await ctx.em.count(GroupMembership, { group });

      // If this is the last member, delete the group entirely
      if (memberCount === 1) {
        await ctx.em.removeAndFlush(group);
        return { success: true, groupDeleted: true };
      }

      // Cannot leave if you are the Super Admin (unless you're the last member, handled above)
      if (group.superAdmin.id === requestingUser.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Super Admin cannot leave without transferring ownership first. Go to Group Settings to assign a new Super Admin.',
        });
      }

      // Archive the user's event wishlists (as per requirements)
      const userWishlists = await ctx.em.find(Wishlist, {
        owner: requestingUser,
        event: { group: { id: input.groupId } },
        type: WishlistType.EVENT,
      });

      for (const wishlist of userWishlists) {
        wishlist.status = WishlistStatus.ARCHIVED;
        wishlist.archivedAt = new Date();
      }

      await ctx.em.removeAndFlush(membership);
      await ctx.em.persistAndFlush(userWishlists);

      return { success: true, groupDeleted: false };
    }),

  uploadGroupBanner: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
        cropArea: z
          .object({
            x: z.number(),
            y: z.number(),
            width: z.number(),
            height: z.number(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can update group banner' });

      // Convert base64 to buffer
      const base64Data = parseBase64Image(input.imageData);
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload original (full size) for repositioning later
      const originalUploaded = await uploadImage(buffer, 'banner-original', input.filename);

      // Upload cropped display version
      const croppedUploaded = await uploadImage(buffer, 'banner', input.filename, input.cropArea);

      // Update group's banner URLs and set default centered position
      group.bannerUrl = croppedUploaded.url;
      group.bannerOriginalUrl = originalUploaded.url;
      group.bannerPosition = { y: 50 }; // Default center position

      await ctx.em.persistAndFlush(group);

      return { url: croppedUploaded.url, originalUrl: originalUploaded.url };
    }),

  selectUnsplashBanner: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        photoUrl: z.string(),
        photoId: z.string(),
        photographer: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can update group banner' });

      // Download image from Unsplash
      console.log('[Unsplash] Downloading image from:', input.photoUrl);
      const response = await fetch(input.photoUrl);
      if (!response.ok) {
        console.error('[Unsplash] Download failed:', response.status, response.statusText);
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to download image from Unsplash' });
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      console.log('[Unsplash] Downloaded buffer size:', buffer.length, 'bytes');

      // Upload original (full size) for repositioning later
      const originalUploaded = await uploadImage(buffer, 'banner-original', `unsplash-${input.photoId}.jpg`);

      // Upload cropped display version
      const croppedUploaded = await uploadImage(buffer, 'banner', `unsplash-${input.photoId}.jpg`);

      // Update group's banner URLs and set default centered position
      group.bannerUrl = croppedUploaded.url;
      group.bannerOriginalUrl = originalUploaded.url;
      group.bannerPosition = { y: 50 }; // Default center position

      await ctx.em.persistAndFlush(group);

      return { url: croppedUploaded.url, originalUrl: originalUploaded.url };
    }),

  repositionGroupBanner: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        y: z.number().min(0).max(100), // Vertical offset percentage
        x: z.number().min(0).max(100).optional(), // Horizontal offset percentage
        zoom: z.number().min(1).max(3).optional(), // Zoom level
        cropArea: z.object({
          x: z.number(),
          y: z.number(),
          width: z.number(),
          height: z.number(),
        }).optional(),
        height: z.number().min(100).max(130).optional(), // Height percentage (100-130)
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can reposition group banner' });

      // Update banner position and height
      group.bannerPosition = {
        y: input.y,
        x: input.x ?? 50,
        zoom: input.zoom ?? 1,
        cropArea: input.cropArea
      };
      if (input.height !== undefined) {
        group.bannerHeightPercent = input.height;
      }
      await ctx.em.persistAndFlush(group);

      return { success: true, position: group.bannerPosition, height: group.bannerHeightPercent };
    }),

  removeGroupBanner: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if user is admin
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group,
        role: GroupRole.ADMIN,
      });

      if (!membership) throw new TRPCError({ code: 'FORBIDDEN', message: 'Only admins can remove group banner' });

      // Remove banner URLs
      group.bannerUrl = undefined;
      group.bannerOriginalUrl = undefined;
      group.bannerPosition = undefined;
      group.bannerHeightPercent = 100; // Reset to default

      await ctx.em.persistAndFlush(group);

      return { success: true };
    }),

  getRecentActivity: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        limit: z.number().optional().default(10),
        cursor: z.string().optional(), // ISO date string for cursor-based pagination
      })
    )
    .query(async ({ ctx, input }) => {
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Check if requesting user is a member of the group
      const requestingMembership = await ctx.em.findOne(GroupMembership, {
        user: requestingUser,
        group,
      });

      if (!requestingMembership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You must be a member to view activity' });
      }

      // Get all events for this group
      const events = await ctx.em.find(Event, { group });
      const eventIds = events.map((e) => e.id);

      if (eventIds.length === 0) {
        return { activities: [], nextCursor: null, hasMore: false };
      }

      // Get all wishlists for these events with owner info
      const wishlists = await ctx.em.find(
        Wishlist,
        { event: { $in: eventIds } },
        { populate: ['owner', 'event'] }
      );
      const wishlistIds = wishlists.map((w) => w.id);
      const wishlistMap = new Map(wishlists.map((w) => [w.id, w]));

      if (wishlistIds.length === 0) {
        return { activities: [], nextCursor: null, hasMore: false };
      }

      // Get time window for activity (last 30 days)
      const activityWindow = new Date();
      activityWindow.setDate(activityWindow.getDate() - 30);

      // For pagination, use cursor as the upper bound if provided
      const cursorDate = input.cursor ? new Date(input.cursor) : null;

      // Collect raw activity from multiple sources
      type RawActivity = {
        id: string;
        type: 'dib' | 'comment' | 'item_added' | 'item_added_own' | 'member_joined' | 'preferences_updated';
        action: string;
        target: string;
        createdAt: Date;
        actor: {
          id: string;
          displayName: string | null;
          avatarUrl: string | null;
        } | null;
        wishlistId?: string;
        wishlistUrl?: string;
      };

      const rawActivities: RawActivity[] = [];

      // Get recent dibs on items in this group's wishlists (excluding requesting user's own items)
      const recentDibs = await ctx.em.find(
        Dib,
        {
          item: { wishlist: { $in: wishlistIds } },
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 50,
          populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'user'],
        }
      );

      for (const dib of recentDibs) {
        // Skip if item is not loaded
        if (!dib.item) continue;
        // Don't show dibs on the requesting user's own items (they shouldn't see who claimed their gifts)
        if (dib.item.wishlist.owner.id === requestingUser.id) continue;

        rawActivities.push({
          id: `dib-${dib.id}`,
          type: 'dib',
          action: 'dibbed',
          target: dib.item.name,
          createdAt: dib.createdAt,
          actor: {
            id: dib.user.id,
            displayName: dib.user.displayName,
            avatarUrl: dib.user.customAvatarUrl || dib.user.generatedAvatarUrl || null,
          },
          wishlistId: dib.item.wishlist.id,
          wishlistUrl: `/wishlists/${dib.item.wishlist.id}?groupId=${input.groupId}`,
        });
      }

      // Get recent comments in this group (not on requesting user's own items unless visibleToOwner)
      const recentComments = await ctx.em.find(
        Comment,
        {
          group,
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 50,
          populate: ['item', 'item.wishlist', 'item.wishlist.owner', 'user'],
        }
      );

      for (const comment of recentComments) {
        // Skip own comments
        if (comment.user.id === requestingUser.id) continue;

        // If this is on the requesting user's item, only show if visibleToOwner
        if (comment.item.wishlist.owner.id === requestingUser.id && !comment.visibleToOwner) {
          continue;
        }

        rawActivities.push({
          id: `comment-${comment.id}`,
          type: 'comment',
          action: 'chatted about',
          target: comment.item.name,
          createdAt: comment.createdAt,
          actor: {
            id: comment.user.id,
            displayName: comment.user.displayName,
            avatarUrl: comment.user.customAvatarUrl || comment.user.generatedAvatarUrl || null,
          },
          wishlistId: comment.item.wishlist.id,
          wishlistUrl: `/wishlists/${comment.item.wishlist.id}?groupId=${input.groupId}`,
        });
      }

      // Get ALL recent items added to wishlists (both by owners and suggestions)
      const recentItems = await ctx.em.find(
        Item,
        {
          wishlist: { $in: wishlistIds },
          createdAt: { $gte: activityWindow },
        },
        {
          orderBy: { createdAt: 'DESC' },
          limit: 100,
          populate: ['wishlist', 'wishlist.owner', 'addedByUser'],
        }
      );

      for (const item of recentItems) {
        const isOwnItem = !item.addedByUser || item.addedByUser.id === item.wishlist.owner.id;
        const isRequestingUsersWishlist = item.wishlist.owner.id === requestingUser.id;

        // Don't show items from requesting user's own wishlist
        if (isRequestingUsersWishlist) continue;

        if (isOwnItem) {
          // Item added by wishlist owner to their own list - use priority-based verbiage
          const priorityVerb = item.priority === 'HIGH' ? 'really wants' :
                               item.priority === 'LOW' ? 'would like' :
                               'would love'; // MEDIUM or default
          rawActivities.push({
            id: `item-own-${item.id}`,
            type: 'item_added_own',
            action: priorityVerb,
            target: item.name,
            createdAt: item.createdAt,
            actor: {
              id: item.wishlist.owner.id,
              displayName: item.wishlist.owner.displayName,
              avatarUrl: item.wishlist.owner.customAvatarUrl || item.wishlist.owner.generatedAvatarUrl || null,
            },
            wishlistId: item.wishlist.id,
            wishlistUrl: `/wishlists/${item.wishlist.id}?groupId=${input.groupId}`,
          });
        } else if (item.addedByUser) {
          // Offlist suggestion by another user
          rawActivities.push({
            id: `item-suggestion-${item.id}`,
            type: 'item_added',
            action: 'suggested',
            target: `${item.name} for ${item.wishlist.owner.displayName}`,
            createdAt: item.createdAt,
            actor: {
              id: item.addedByUser.id,
              displayName: item.addedByUser.displayName,
              avatarUrl: item.addedByUser.customAvatarUrl || item.addedByUser.generatedAvatarUrl || null,
            },
            wishlistId: item.wishlist.id,
            wishlistUrl: `/wishlists/${item.wishlist.id}?groupId=${input.groupId}`,
          });
        }
      }

      // Get recent members who joined this group
      const recentMemberships = await ctx.em.find(
        GroupMembership,
        {
          group,
          joinedAt: { $gte: activityWindow },
        },
        {
          orderBy: { joinedAt: 'DESC' },
          limit: 20,
          populate: ['user'],
        }
      );

      for (const membership of recentMemberships) {
        // Don't show requesting user's own join
        if (membership.user.id === requestingUser.id) continue;

        rawActivities.push({
          id: `member-${membership.id}`,
          type: 'member_joined',
          action: 'joined',
          target: group.name,
          createdAt: membership.joinedAt,
          actor: {
            id: membership.user.id,
            displayName: membership.user.displayName,
            avatarUrl: membership.user.customAvatarUrl || membership.user.generatedAvatarUrl || null,
          },
        });
      }

      // Check for members who updated their gift preferences recently
      // Get all group members and check their updatedAt
      const allMemberships = await ctx.em.find(GroupMembership, { group }, { populate: ['user'] });
      for (const membership of allMemberships) {
        if (membership.user.id === requestingUser.id) continue;
        if (!membership.user.giftPreferences) continue;

        // Check if user was updated recently (within activity window)
        if (membership.user.updatedAt >= activityWindow) {
          // Find their wishlist in this group to link to
          const userWishlist = wishlists.find((w) => w.owner.id === membership.user.id);

          rawActivities.push({
            id: `prefs-${membership.user.id}`,
            type: 'preferences_updated',
            action: 'updated their gift preferences',
            target: '',
            createdAt: membership.user.updatedAt,
            actor: {
              id: membership.user.id,
              displayName: membership.user.displayName,
              avatarUrl: membership.user.customAvatarUrl || membership.user.generatedAvatarUrl || null,
            },
            wishlistId: userWishlist?.id,
            wishlistUrl: userWishlist ? `/wishlists/${userWishlist.id}?groupId=${input.groupId}` : undefined,
          });
        }
      }

      // Sort by date
      rawActivities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      // Consolidate repeated actions by same user within a time window (2 hours)
      const CONSOLIDATION_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours

      type ConsolidatedActivity = {
        id: string;
        type: RawActivity['type'];
        action: string;
        target: string;
        createdAt: Date;
        actor: RawActivity['actor'];
        wishlistId?: string;
        wishlistUrl?: string;
        count?: number;
        isConsolidated?: boolean;
      };

      const consolidated: ConsolidatedActivity[] = [];

      // Pre-group activities by key to avoid O(n²) filtering
      // Group key: actor + type + wishlist
      const activityGroups = new Map<string, RawActivity[]>();
      for (const activity of rawActivities) {
        if (!activity.actor) {
          // Activities without actors go directly to consolidated
          consolidated.push({ ...activity });
          continue;
        }
        const groupKey = `${activity.actor.id}-${activity.type}-${activity.wishlistId || 'none'}`;
        const group = activityGroups.get(groupKey) || [];
        group.push(activity);
        activityGroups.set(groupKey, group);
      }

      // Process each group of similar activities
      for (const [groupKey, activities] of activityGroups) {
        // Sort activities in this group by date (most recent first)
        activities.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

        // Find activities within consolidation window of the most recent one
        const mostRecent = activities[0];
        const withinWindow = activities.filter(
          (a) => Math.abs(a.createdAt.getTime() - mostRecent.createdAt.getTime()) <= CONSOLIDATION_WINDOW_MS
        );

        const activity = mostRecent;

        if (withinWindow.length > 1 && (activity.type === 'item_added_own' || activity.type === 'dib')) {
          // Consolidate multiple items added or multiple dibs
          const wishlist = activity.wishlistId ? wishlistMap.get(activity.wishlistId) : null;
          const ownerName = wishlist?.owner.displayName || 'their';

          if (activity.type === 'item_added_own') {
            consolidated.push({
              id: `consolidated-items-${activity.actor!.id}-${activity.createdAt.getTime()}`,
              type: 'item_added_own',
              action: `added ${withinWindow.length} new items to`,
              target: ownerName === 'their' ? 'their list' : `${getPossessive(ownerName)} list`,
              createdAt: activity.createdAt,
              actor: activity.actor!,
              wishlistId: activity.wishlistId,
              wishlistUrl: activity.wishlistUrl,
              count: withinWindow.length,
              isConsolidated: true,
            });
          } else if (activity.type === 'dib') {
            consolidated.push({
              id: `consolidated-dibs-${activity.actor!.id}-${activity.createdAt.getTime()}`,
              type: 'dib',
              action: `called dibs on ${withinWindow.length} items from`,
              target: ownerName === 'their' ? 'their list' : `${getPossessive(ownerName)} list`,
              createdAt: activity.createdAt,
              actor: activity.actor!,
              wishlistId: activity.wishlistId,
              wishlistUrl: activity.wishlistUrl,
              count: withinWindow.length,
              isConsolidated: true,
            });
          }
        } else {
          // Single activity or type that shouldn't be consolidated
          consolidated.push({ ...activity });
        }
      }

      // Re-sort and limit
      consolidated.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      // Apply cursor filtering if cursor is provided
      let filteredActivities = consolidated;
      if (cursorDate) {
        filteredActivities = consolidated.filter((a) => a.createdAt < cursorDate);
      }

      // Get one more than limit to check if there are more results
      const limitPlusOne = filteredActivities.slice(0, input.limit + 1);
      const hasMore = limitPlusOne.length > input.limit;
      const activities = limitPlusOne.slice(0, input.limit);

      // Get next cursor from last item
      const nextCursor = hasMore && activities.length > 0 ? activities[activities.length - 1].createdAt.toISOString() : null;

      return {
        activities,
        nextCursor,
        hasMore,
      };
    }),

  /**
   * Generate a support code for the group (Super Admin only)
   * Allows site admins to temporarily access group data with permissions
   */
  generateSupportCode: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        permissions: z.array(z.nativeEnum(SupportPermission)),
        expiresInHours: z.number().min(1).max(168).default(24), // Max 7 days
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId }, { populate: ['superAdmin'] });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Only super admin can generate support codes
      if (group.superAdmin.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the group owner can generate support codes',
        });
      }

      // Check if there's already an active support code
      const existingCode = await ctx.em.findOne(SupportCode, {
        group: group.id,
        expiresAt: { $gt: new Date() },
        revokedAt: null,
        usedAt: null,
      });

      if (existingCode) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'An active support code already exists. Revoke it first to generate a new one.',
        });
      }

      // Generate code
      const code = generateSupportCode();
      const expiresAt = new Date(Date.now() + input.expiresInHours * 60 * 60 * 1000);

      const supportCode = new SupportCode(code, group, user, expiresAt, input.permissions);

      // Log the action
      const auditLog = new AuditLog(
        user,
        AuditAction.SUPPORT_CODE_GENERATED,
        'group',
        group.id,
        {
          permissions: input.permissions,
          expiresAt: expiresAt.toISOString(),
        }
      );
      auditLog.supportCode = supportCode;

      await ctx.em.persistAndFlush([supportCode, auditLog]);

      return {
        code: supportCode.code,
        expiresAt: supportCode.expiresAt,
        permissions: supportCode.permissions,
      };
    }),

  /**
   * Get active support codes for a group (Super Admin only)
   */
  getSupportCodes: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId }, { populate: ['superAdmin'] });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Only super admin can view support codes
      if (group.superAdmin.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the group owner can view support codes',
        });
      }

      const codes = await ctx.em.find(
        SupportCode,
        { group: group.id },
        { orderBy: { createdAt: 'desc' }, limit: 10, populate: ['usedBy'] }
      );

      const now = new Date();

      return codes.map((code) => ({
        id: code.id,
        code: code.code,
        permissions: code.permissions,
        expiresAt: code.expiresAt,
        revokedAt: code.revokedAt,
        usedAt: code.usedAt,
        usedBy: code.usedBy
          ? {
              id: code.usedBy.id,
              displayName: code.usedBy.displayName,
            }
          : null,
        createdAt: code.createdAt,
        status: code.revokedAt
          ? 'revoked'
          : code.usedAt
            ? 'used'
            : code.expiresAt < now
              ? 'expired'
              : 'active',
      }));
    }),

  /**
   * Revoke a support code (Super Admin only)
   */
  revokeSupportCode: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        codeId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const group = await ctx.em.findOne(Group, { id: input.groupId }, { populate: ['superAdmin'] });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });

      // Only super admin can revoke support codes
      if (group.superAdmin.id !== user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only the group owner can revoke support codes',
        });
      }

      const supportCode = await ctx.em.findOne(SupportCode, {
        id: input.codeId,
        group: group.id,
      });

      if (!supportCode) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Support code not found' });
      }

      if (supportCode.revokedAt) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Support code already revoked' });
      }

      supportCode.revokedAt = new Date();

      // Log the action
      const auditLog = new AuditLog(
        user,
        AuditAction.SUPPORT_CODE_REVOKED,
        'support_code',
        supportCode.id,
        { groupId: group.id }
      );
      auditLog.supportCode = supportCode;

      await ctx.em.persistAndFlush([supportCode, auditLog]);

      return { success: true };
    }),

  /**
   * List all orphaned wishlists for a group.
   * Orphaned wishlists are those whose owners are no longer members of the group.
   * This includes placeholder users (unclaimed invites) and users who left or were removed.
   * Only accessible by group admins.
   */
  listOrphanedWishlists: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOneOrFail(User, { email: ctx.user.email });

      // Verify admin permission
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group: { id: input.groupId },
      });

      if (!membership || membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can view orphaned wishlists' });
      }

      const { Wishlist } = await import('../../../entities/wishlist/Wishlist.entity');
      const { Event } = await import('../../../entities/event/Event.entity');

      // Get all events for this group
      const events = await ctx.em.find(Event, { group: { id: input.groupId } });
      const eventIds = events.map(e => e.id);

      if (eventIds.length === 0) {
        return [];
      }

      // Find all wishlists for events in this group
      const allWishlists = await ctx.em.find(
        Wishlist,
        { event: { id: { $in: eventIds } } },
        { populate: ['owner', 'event'], orderBy: { createdAt: 'DESC' } }
      );

      if (allWishlists.length === 0) {
        return [];
      }

      // Get all group memberships
      const groupMemberships = await ctx.em.find(
        GroupMembership,
        { group: { id: input.groupId } },
        { populate: ['user'] }
      );

      const memberUserIds = new Set(groupMemberships.map(m => m.user.id));

      // Filter to wishlists where the owner is NOT a member of the group
      const orphanedWishlists = allWishlists.filter(w => !memberUserIds.has(w.owner.id));

      if (orphanedWishlists.length === 0) {
        return [];
      }

      // Get invite information for each orphaned wishlist owner
      const invites = await ctx.em.find(
        GroupInvite,
        {
          group: { id: input.groupId },
          emailInvitedUser: { $in: orphanedWishlists.map(w => normalizeEmail(w.owner.email)) },
        },
        { populate: ['createdBy'] }
      );

      const inviteByEmail = new Map(invites.map(inv => [inv.emailInvitedUser ? normalizeEmail(inv.emailInvitedUser) : null, inv]));

      return orphanedWishlists.map((wishlist) => {
        const invite = inviteByEmail.get(normalizeEmail(wishlist.owner.email));
        return {
          id: wishlist.id,
          type: wishlist.type,
          name: wishlist.name,
          description: wishlist.description,
          eventId: wishlist.event?.id,
          eventName: wishlist.event?.name,
          createdBy: invite ? {
            id: invite.createdBy.id,
            displayName: invite.createdBy.displayName,
            email: invite.createdBy.email,
          } : undefined,
          createdAt: wishlist.createdAt,
          orphanedAt: wishlist.owner.placeholderCreatedAt,
          inviteEmail: wishlist.owner.email,
        };
      });
    }),

  /**
   * Delete an orphaned wishlist permanently.
   * This deletes a wishlist owned by a user who is no longer a member of the group.
   * Only accessible by group admins.
   */
  deleteOrphanedWishlist: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        pendingWishlistId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOneOrFail(User, { email: ctx.user.email });

      // Verify admin permission
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group: { id: input.groupId },
      });

      if (!membership || membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can delete orphaned wishlists' });
      }

      // Find the orphaned wishlist
      const { Wishlist } = await import('../../../entities/wishlist/Wishlist.entity');
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.pendingWishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Verify the wishlist belongs to an event in this group
      if (!wishlist.event || wishlist.event.group.id !== input.groupId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Wishlist does not belong to this group' });
      }

      // Verify the owner is NOT a member of the group
      const ownerMembership = await ctx.em.findOne(GroupMembership, {
        user: { id: wishlist.owner.id },
        group: { id: input.groupId },
      });

      if (ownerMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This wishlist is not orphaned - owner is still a member' });
      }

      // Delete the wishlist
      ctx.em.remove(wishlist);
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * Reassign an orphaned wishlist to a group member.
   * Only accessible by group admins.
   */
  reassignOrphanedWishlist: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        pendingWishlistId: z.string().uuid(),
        newOwnerId: z.string().uuid(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOneOrFail(User, { email: ctx.user.email });

      // Verify admin permission
      const membership = await ctx.em.findOne(GroupMembership, {
        user,
        group: { id: input.groupId },
      });

      if (!membership || membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can reassign orphaned wishlists' });
      }

      // Find the orphaned wishlist
      const { Wishlist } = await import('../../../entities/wishlist/Wishlist.entity');
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.pendingWishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Verify the wishlist belongs to an event in this group
      if (!wishlist.event || wishlist.event.group.id !== input.groupId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Wishlist does not belong to this group' });
      }

      // Verify the owner is NOT a member of the group (i.e., it's orphaned)
      const currentOwnerMembership = await ctx.em.findOne(GroupMembership, {
        user: { id: wishlist.owner.id },
        group: { id: input.groupId },
      });

      if (currentOwnerMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This wishlist is not orphaned - owner is still a member' });
      }

      // Verify new owner is a group member
      const newOwner = await ctx.em.findOne(User, { id: input.newOwnerId });
      if (!newOwner) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      const newOwnerMembership = await ctx.em.findOne(GroupMembership, {
        user: newOwner,
        group: { id: input.groupId },
      });

      if (!newOwnerMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User is not a member of this group' });
      }

      // Reassign the wishlist to the new owner
      wishlist.owner = newOwner;

      await ctx.em.flush();

      // Notify the new owner
      await NotificationService.notifyWishlistReassigned(
        ctx.em,
        newOwner.id,
        wishlist.name,
        wishlist.id
      );

      return {
        success: true,
        wishlistId: wishlist.id,
        wishlistName: wishlist.name,
      };
    }),
});
