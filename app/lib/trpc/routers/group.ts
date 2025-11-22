import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { User } from '../../../entities/user/User.entity';
import { Event, EventMembershipMode } from '../../../entities/event/Event.entity';
import { Wishlist, WishlistType, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { GroupInvite, InviteType } from '../../../entities/group_invite/GroupInvite.entity';
import { GroupBlock } from '../../../entities/group_block/GroupBlock.entity';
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
import { uploadImage } from '../../storage/local';
import { NotificationService } from '../../services/notification.service';
import { sendGroupInviteEmail } from '../../email/templates/group-invite-email';

export const groupRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const memberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group', 'group.superAdmin'] });

    const results = await Promise.all(
      memberships.map(async (m) => {
        // Get member count
        const memberCount = await ctx.em.count(GroupMembership, { group: m.group });

        // Get active events (isActive = true)
        const activeEvents = await ctx.em.find(Event, { group: m.group, isActive: true });
        const activeEventCount = activeEvents.length;

        // Get wishlists within active events
        const activeEventIds = activeEvents.map(e => e.id);
        const listCount = await ctx.em.count(Wishlist, {
          event: { $in: activeEventIds },
          type: WishlistType.EVENT
        });

        return {
          group: m.group,
          role: m.role,
          membership: m,
          isSuperAdmin: m.group.superAdmin.id === user.id,
          stats: {
            memberCount,
            activeEventCount,
            listCount,
          },
        };
      })
    );

    return results;
  }),

  getById: protectedProcedure.input(z.object({ id: z.string() })).query(async ({ ctx, input }) => {
    const group = await ctx.em.findOne(Group, { id: input.id }, { populate: ['superAdmin'] });
    if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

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
        name: z.string().optional(),
        description: z.string().optional(),
        themeColor: z.string().optional(),
        avatarUrl: z.string().optional(),
        bannerUrl: z.string().optional(),
        settings: z
          .object({
            enableBirthdays: z.boolean().optional(),
            enableSnowEffect: z.boolean().optional(),
            dibsLockoutDays: z.number().optional(),
            groupDibsEnabled: z.boolean().optional(),
            groupDibsMinPrice: z.number().optional(),
            enableSpendingRatioBar: z.boolean().optional(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.em.findOne(Group, { id: input.id });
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

      if (input.name) group.name = input.name;
      if (input.description !== undefined) group.description = input.description;
      if (input.themeColor) group.themeColor = input.themeColor;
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
      for (const event of activeEvents) {
        // Check if user already has a wishlist for this event (archived or active)
        const existingWishlist = await ctx.em.findOne(Wishlist, {
          owner: newUser,
          event,
          type: WishlistType.EVENT,
        });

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
        avatarUrl: z.string().url().optional().nullable(),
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

      // Update per-group identity
      membership.perGroupDisplayName = input.displayName ?? undefined;
      membership.perGroupAvatarUrl = input.avatarUrl ?? undefined;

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
      const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, '');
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
      const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, '');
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
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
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
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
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
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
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

      // Check if the invited email is already a member
      const existingUser = await ctx.em.findOne(User, { email: input.email });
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

      // Check if there's already an active email invite for this email
      const existingInvite = await ctx.em.findOne(GroupInvite, {
        group,
        type: InviteType.EMAIL,
        emailInvitedUser: input.email,
        isActive: true,
        expiresAt: { $gt: new Date() },
      });

      if (existingInvite) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'An active invitation already exists for this email',
        });
      }

      // Generate invite token
      const plainToken = generateInviteToken();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

      // Create EMAIL type invite
      const invite = new GroupInvite(group, plainToken, InviteType.EMAIL, user, expiresAt);
      invite.emailInvitedUser = input.email;
      invite.maxUses = 1; // Email invites are single-use

      await ctx.em.persistAndFlush(invite);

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
      if (invite.emailInvitedUser?.toLowerCase() !== user.email.toLowerCase()) {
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
      for (const event of activeEvents) {
        const existingWishlist = await ctx.em.findOne(Wishlist, {
          owner: user,
          event,
          type: WishlistType.EVENT,
        });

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

      // Mark invite as used
      invite.isActive = false;
      invite.usedCount += 1;
      invite.lastUsedAt = new Date();

      await ctx.em.persistAndFlush([membership, invite, ...wishlists]);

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
      if (invite.emailInvitedUser?.toLowerCase() !== user.email.toLowerCase()) {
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
      let expectedType: InviteType;

      if (input.code) {
        if (!isValidJoinCode(input.code)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid join code format' });
        }
        // For CODE type, token is stored as plaintext
        tokenValue = input.code;
        expectedType = InviteType.CODE;
      } else {
        if (!input.token) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Token is required' });
        }
        if (!isValidInviteToken(input.token)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid invite token format' });
        }
        // For LINK type, token is also stored as plaintext
        tokenValue = input.token;
        expectedType = InviteType.LINK;
      }

      // Find matching active invite (not expired)
      const invite = await ctx.em.findOne(
        GroupInvite,
        {
          token: tokenValue,
          type: expectedType,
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
      for (const event of activeEvents) {
        // Check if user already has a wishlist for this event (archived or active)
        const existingWishlist = await ctx.em.findOne(Wishlist, {
          owner: user,
          event,
          type: WishlistType.EVENT,
        });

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

      // Increment invite.usedCount
      invite.usedCount += 1;

      // Update lastUsedAt
      invite.lastUsedAt = new Date();

      await ctx.em.persistAndFlush([membership, invite, ...wishlists]);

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

      return memberships.map((membership) => {
        // Get effective display for this user in this group context
        const effectiveDisplay = getEffectiveUserDisplay(membership.user, membership);

        return {
          id: membership.id,
          user: {
            id: membership.user.id,
            // Use effective display (per-group override or global fallback)
            displayName: effectiveDisplay.effectiveDisplayName,
            avatarUrl: effectiveDisplay.effectiveAvatarUrl,
            birthDate: shareBirthdays ? membership.user.birthDate : undefined,
            showAge: shareBirthdays ? membership.user.showAge : undefined,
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
      const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, '');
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
    .input(z.object({ groupId: z.string().uuid(), limit: z.number().optional().default(10) }))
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

      // For now, return empty array - will implement activity tracking later
      return [];
    }),
});
