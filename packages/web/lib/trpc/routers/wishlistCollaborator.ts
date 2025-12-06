import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { TRPCError } from '@trpc/server';
import { User } from '../../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../../entities/wishlist/Wishlist.entity';
import { WishlistCollaborator } from '../../../entities/wishlist/WishlistCollaborator.entity';
import { WishlistInvite, WishlistInviteStatus } from '../../../entities/wishlist/WishlistInvite.entity';
import { WishlistLink } from '../../../entities/wishlist/WishlistLink.entity';
import { Event, EventListMode } from '../../../entities/event/Event.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { generateInviteToken, isValidInviteToken } from '../../utils/invite-tokens';
import { getExpiryDate, EXPIRY_DURATIONS } from '../../utils/date';
import { NotificationService } from '../../services/notification.service';
import { sendCollaboratorInviteEmail } from '../../email/templates/collaborator-invite-email';
import { getAvatarUrl } from '../../utils/avatar';
import { normalizeEmail } from '../../utils/email';
import type { EntityManager } from '@mikro-orm/core';
import { ActiveSupportSession } from '../context';
import { SupportPermission } from '@/shared/types/support-permission';

const MAX_COLLABORATORS_PER_LIST = 10;

/**
 * Helper function to check if a user can manage items on a wishlist
 * @param em - Entity manager
 * @param wishlistId - Wishlist ID
 * @param userId - User ID
 * @param supportSession - Optional active support session for super admin access
 */
export async function canManageWishlistItems(
  em: EntityManager,
  wishlistId: string,
  userId: string,
  supportSession?: ActiveSupportSession | null
): Promise<boolean> {
  const wishlist = await em.findOne(
    Wishlist,
    { id: wishlistId },
    { populate: ['owner', 'event', 'event.group'] }
  );
  if (!wishlist) return false;

  // Owner can always manage
  if (wishlist.owner.id === userId) return true;

  // Check if user has an active support session with EDIT_ITEMS permission for this group
  if (supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS)) {
    // Verify the wishlist belongs to the group the support code is for
    const wishlistGroupId = wishlist.event?.group?.id;
    if (wishlistGroupId && wishlistGroupId === supportSession.groupId) {
      // Verify the support session hasn't expired
      if (supportSession.expiresAt > new Date()) {
        return true;
      }
    }
  }

  // For EVENT wishlists with SINGLE_SHARED_LIST mode, any group member can manage items
  // (including recipients - they just can't see dib activity)
  if (wishlist.type === WishlistType.EVENT && wishlist.event?.group) {
    const event = await em.findOne(Event, { id: wishlist.event.id });
    if (event?.listMode === EventListMode.SINGLE_SHARED_LIST) {
      const membership = await em.findOne(GroupMembership, {
        user: { id: userId },
        group: { id: wishlist.event.group.id },
      });
      if (membership) return true;
    }
  }

  // For personal CUSTOM wishlists, check if user is a collaborator
  const collaborator = await em.findOne(WishlistCollaborator, {
    wishlist: { id: wishlistId },
    user: { id: userId },
  });

  return !!collaborator;
}

/**
 * Helper function to check if a user is an admin/creator for an event's single shared list
 */
async function canManageEventCollaborators(
  em: EntityManager,
  eventId: string,
  userId: string
): Promise<boolean> {
  const event = await em.findOne(Event, { id: eventId }, { populate: ['group', 'createdBy'] });
  if (!event) return false;

  // Event creator can manage
  if (event.createdBy?.id === userId) return true;

  // Group admins can manage
  const membership = await em.findOne(GroupMembership, {
    user: { id: userId },
    group: { id: event.group.id },
  });

  return membership?.role === GroupRole.ADMIN;
}

export const wishlistCollaboratorRouter = router({
  // ===================================
  // PERSONAL LIST INVITE PROCEDURES
  // ===================================

  /**
   * Send an email invite for a personal CUSTOM list
   */
  sendInvite: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        email: z.string().email(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });

      // Only owner can send invites
      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can invite collaborators' });
      }

      // Only CUSTOM lists support personal invites
      if (wishlist.type !== WishlistType.CUSTOM) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Only custom lists support collaborators',
        });
      }

      // Check max collaborators limit
      const existingCollaborators = await ctx.em.count(WishlistCollaborator, {
        wishlist: { id: wishlist.id },
      });
      if (existingCollaborators >= MAX_COLLABORATORS_PER_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `A list can have at most ${MAX_COLLABORATORS_PER_LIST} collaborators`,
        });
      }

      // Check for existing pending invite for this email
      const existingInvite = await ctx.em.findOne(WishlistInvite, {
        wishlist: { id: wishlist.id },
        invitedEmail: normalizeEmail(input.email),
        status: WishlistInviteStatus.PENDING,
        expiresAt: { $gt: new Date() },
      });
      if (existingInvite) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'An invite has already been sent to this email',
        });
      }

      // Check if email is already a collaborator
      const invitedUser = await ctx.em.findOne(User, { email: normalizeEmail(input.email) });
      if (invitedUser) {
        const existingCollab = await ctx.em.findOne(WishlistCollaborator, {
          wishlist: { id: wishlist.id },
          user: { id: invitedUser.id },
        });
        if (existingCollab) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'This user is already a collaborator',
          });
        }
      }

      // Can't invite yourself
      if (normalizeEmail(input.email) === normalizeEmail(user.email)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You cannot invite yourself',
        });
      }

      // Auto-unlink any linked lists (collaboration and linking are mutually exclusive)
      const links = await ctx.em.find(WishlistLink, {
        $or: [
          { wishlistA: { id: wishlist.id } },
          { wishlistB: { id: wishlist.id } },
        ],
      });
      for (const link of links) {
        ctx.em.remove(link);
      }

      // Create invite
      const token = generateInviteToken();
      const expiresAt = getExpiryDate(EXPIRY_DURATIONS.INVITE);

      const invite = new WishlistInvite(
        wishlist,
        normalizeEmail(input.email),
        user,
        token,
        expiresAt
      );

      if (invitedUser) {
        invite.invitedUser = invitedUser;
      }

      ctx.em.persist(invite);
      await ctx.em.flush();

      // Send email invite
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dib.gifts';
      await sendCollaboratorInviteEmail({
        to: normalizeEmail(input.email),
        inviterName: user.displayName || user.email,
        wishlistName: wishlist.name,
        inviteUrl: `${baseUrl}/invite/wishlist?token=${token}`,
      });

      return { success: true, inviteId: invite.id };
    }),

  /**
   * List pending invites for a wishlist (owner only)
   */
  listInvites: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      const invites = await ctx.em.find(
        WishlistInvite,
        {
          wishlist: { id: wishlist.id },
          status: WishlistInviteStatus.PENDING,
          expiresAt: { $gt: new Date() },
        },
        { orderBy: { createdAt: 'DESC' } }
      );

      return invites.map((invite) => ({
        id: invite.id,
        email: invite.invitedEmail,
        status: invite.status,
        createdAt: invite.createdAt,
        expiresAt: invite.expiresAt,
        isExpired: invite.expiresAt < new Date() && invite.status === WishlistInviteStatus.PENDING,
      }));
    }),

  /**
   * Revoke a pending invite
   */
  revokeInvite: protectedProcedure
    .input(z.object({ inviteId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const invite = await ctx.em.findOne(
        WishlistInvite,
        { id: input.inviteId },
        { populate: ['wishlist', 'wishlist.owner'] }
      );
      if (!invite) throw new TRPCError({ code: 'NOT_FOUND' });

      if (invite.wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      if (invite.status !== WishlistInviteStatus.PENDING) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Can only revoke pending invites' });
      }

      invite.status = WishlistInviteStatus.EXPIRED;
      invite.respondedAt = new Date();
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * List pending invites for the current user
   */
  listPendingInvitesForUser: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

    const invites = await ctx.em.find(
      WishlistInvite,
      {
        $or: [
          { invitedUser: { id: user.id } },
          { invitedEmail: normalizeEmail(user.email) },
        ],
        status: WishlistInviteStatus.PENDING,
        expiresAt: { $gt: new Date() },
      },
      { populate: ['wishlist', 'invitedBy'], orderBy: { createdAt: 'DESC' } }
    );

    return invites.map((invite) => ({
      id: invite.id,
      wishlistId: invite.wishlist.id,
      wishlistName: invite.wishlist.name,
      inviterName: invite.invitedBy.displayName || invite.invitedBy.email,
      inviterAvatar: getAvatarUrl(invite.invitedBy),
      createdAt: invite.createdAt,
      expiresAt: invite.expiresAt,
    }));
  }),

  /**
   * Accept a wishlist invite (by ID from dashboard or token from email)
   */
  acceptInvite: protectedProcedure
    .input(
      z.object({
        inviteId: z.string().optional(),
        token: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!input.inviteId && !input.token) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Either inviteId or token is required' });
      }

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      let invite: WishlistInvite | null = null;

      if (input.token) {
        if (!isValidInviteToken(input.token)) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid token format' });
        }
        invite = await ctx.em.findOne(
          WishlistInvite,
          { token: input.token },
          { populate: ['wishlist', 'wishlist.owner', 'invitedBy'] }
        );
      } else if (input.inviteId) {
        invite = await ctx.em.findOne(
          WishlistInvite,
          { id: input.inviteId },
          { populate: ['wishlist', 'wishlist.owner', 'invitedBy'] }
        );
      }

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      // Verify the invite is for this user
      if (
        invite.invitedUser?.id !== user.id &&
        normalizeEmail(invite.invitedEmail) !== normalizeEmail(user.email)
      ) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'This invite is not for you' });
      }

      if (invite.status !== WishlistInviteStatus.PENDING) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has already been used' });
      }

      if (invite.expiresAt < new Date()) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has expired' });
      }

      // Check max collaborators limit
      const existingCollaborators = await ctx.em.count(WishlistCollaborator, {
        wishlist: { id: invite.wishlist.id },
      });
      if (existingCollaborators >= MAX_COLLABORATORS_PER_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This list has reached its maximum number of collaborators',
        });
      }

      // Check if already a collaborator
      const existingCollab = await ctx.em.findOne(WishlistCollaborator, {
        wishlist: { id: invite.wishlist.id },
        user: { id: user.id },
      });
      if (existingCollab) {
        // Mark invite as accepted anyway
        invite.status = WishlistInviteStatus.ACCEPTED;
        invite.respondedAt = new Date();
        await ctx.em.flush();
        return { success: true, wishlistId: invite.wishlist.id };
      }

      // Create collaborator
      const collaborator = new WishlistCollaborator(invite.wishlist, user, invite.invitedBy);
      ctx.em.persist(collaborator);

      // Update invite
      invite.status = WishlistInviteStatus.ACCEPTED;
      invite.respondedAt = new Date();
      if (!invite.invitedUser) {
        invite.invitedUser = user;
      }

      await ctx.em.flush();

      // Notify the owner
      await NotificationService.notifyWishlistInviteAccepted(
        ctx.em,
        invite.invitedBy.id,
        user.displayName || user.email,
        invite.wishlist.name,
        invite.wishlist.id
      );

      return { success: true, wishlistId: invite.wishlist.id };
    }),

  /**
   * Decline a wishlist invite
   */
  declineInvite: protectedProcedure
    .input(
      z.object({
        inviteId: z.string().optional(),
        token: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!input.inviteId && !input.token) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Either inviteId or token is required' });
      }

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      let invite: WishlistInvite | null = null;

      if (input.token) {
        invite = await ctx.em.findOne(WishlistInvite, { token: input.token });
      } else if (input.inviteId) {
        invite = await ctx.em.findOne(WishlistInvite, { id: input.inviteId });
      }

      if (!invite) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invite not found' });
      }

      // Verify the invite is for this user
      if (
        invite.invitedUser?.id !== user.id &&
        normalizeEmail(invite.invitedEmail) !== normalizeEmail(user.email)
      ) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'This invite is not for you' });
      }

      if (invite.status !== WishlistInviteStatus.PENDING) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has already been used' });
      }

      invite.status = WishlistInviteStatus.DECLINED;
      invite.respondedAt = new Date();
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * Remove a collaborator from a personal list (owner only)
   */
  removeCollaborator: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      if (wishlist.owner.id !== user.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the owner can remove collaborators' });
      }

      const collaborator = await ctx.em.findOne(WishlistCollaborator, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });

      if (!collaborator) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Collaborator not found' });
      }

      ctx.em.remove(collaborator);
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * List collaborators for a wishlist
   */
  listCollaborators: protectedProcedure
    .input(z.object({ wishlistId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      // Only owner or collaborators can see the list
      const canView = await canManageWishlistItems(ctx.em, wishlist.id, user.id);
      if (!canView) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      const collaborators = await ctx.em.find(
        WishlistCollaborator,
        { wishlist: { id: wishlist.id } },
        { populate: ['user'], orderBy: { addedAt: 'ASC' } }
      );

      return collaborators.map((collab) => ({
        id: collab.id,
        userId: collab.user.id,
        displayName: collab.user.displayName || collab.user.email,
        avatarUrl: getAvatarUrl(collab.user),
        addedAt: collab.addedAt,
      }));
    }),

  // ===================================
  // SINGLE EVENT LIST PROCEDURES
  // ===================================

  /**
   * Add a group member as collaborator to a single event list
   */
  addEventCollaborator: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This event does not have a shared list',
        });
      }

      // Check if user can manage collaborators
      const canManage = await canManageEventCollaborators(ctx.em, event.id, user.id);
      if (!canManage) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only event creators and admins can manage collaborators' });
      }

      // Verify target user is a group member
      const targetMembership = await ctx.em.findOne(GroupMembership, {
        user: { id: input.userId },
        group: { id: event.group.id },
      });
      if (!targetMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User is not a member of this group' });
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event wishlist not found' });
      }

      // Check if already a collaborator
      const existingCollab = await ctx.em.findOne(WishlistCollaborator, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });
      if (existingCollab) {
        return { success: true, alreadyCollaborator: true };
      }

      // Add as collaborator
      const targetUser = await ctx.em.findOne(User, { id: input.userId });
      if (!targetUser) throw new TRPCError({ code: 'NOT_FOUND' });

      const collaborator = new WishlistCollaborator(wishlist, targetUser, user);
      ctx.em.persist(collaborator);
      await ctx.em.flush();

      // Notify the added user
      await NotificationService.notifyWishlistCollaboratorAdded(
        ctx.em,
        targetUser.id,
        user.displayName || user.email,
        event.name,
        wishlist.id,
        user.id
      );

      return { success: true, alreadyCollaborator: false };
    }),

  /**
   * Remove a collaborator from a single event list
   */
  removeEventCollaborator: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This event does not have a shared list',
        });
      }

      // Cannot remove the event creator
      if (event.createdBy?.id === input.userId) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot remove the event creator from collaborators',
        });
      }

      // Check if user can manage collaborators
      const canManage = await canManageEventCollaborators(ctx.em, event.id, user.id);
      if (!canManage) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event wishlist not found' });
      }

      const collaborator = await ctx.em.findOne(WishlistCollaborator, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });

      if (!collaborator) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Collaborator not found' });
      }

      ctx.em.remove(collaborator);
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * List collaborators for a single event list
   */
  listEventCollaborators: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      // Verify user is a group member
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { id: user.id },
        group: { id: event.group.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        return [];
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        return [];
      }

      const collaborators = await ctx.em.find(
        WishlistCollaborator,
        { wishlist: { id: wishlist.id } },
        { populate: ['user'], orderBy: { addedAt: 'ASC' } }
      );

      return collaborators.map((collab) => ({
        id: collab.id,
        userId: collab.user.id,
        displayName: collab.user.displayName || collab.user.email,
        avatarUrl: getAvatarUrl(collab.user),
        addedAt: collab.addedAt,
        isEventCreator: event.createdBy?.id === collab.user.id,
      }));
    }),
});
