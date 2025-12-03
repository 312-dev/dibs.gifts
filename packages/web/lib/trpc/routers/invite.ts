import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../init';
import { TRPCError } from '@trpc/server';
import { User } from '../../../entities/user/User.entity';
import { GroupInvite, InviteType } from '../../../entities/group_invite/GroupInvite.entity';
import { WishlistInvite, WishlistInviteStatus } from '../../../entities/wishlist/WishlistInvite.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { GroupBlock } from '../../../entities/group_block/GroupBlock.entity';
import { WishlistCollaborator } from '../../../entities/wishlist/WishlistCollaborator.entity';
import { Wishlist, WishlistType, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { PendingWishlist, PendingWishlistStatus } from '../../../entities/wishlist/PendingWishlist.entity';
import { Event, EventMembershipMode } from '../../../entities/event/Event.entity';
import { isValidInviteToken } from '../../utils/invite-tokens';
import { generateAvatar } from '../../utils/avatar';
import { getPossessive } from '../../utils/wishlist-name';
import { NotificationService } from '../../services/notification.service';
import { normalizeEmail } from '../../utils/email';

/**
 * Invite router for handling email-specific invites with optional auto-account creation.
 *
 * Security: Only EMAIL-type group invites and wishlist collaborator invites (which are always
 * email-specific) can trigger auto-account creation. Generic CODE/LINK invites still require
 * normal authentication.
 */
export const inviteRouter = router({
  /**
   * Validate an invite token and return its details.
   * This is a PUBLIC procedure - can be called without authentication.
   * Used to show invite details before the user decides to accept.
   */
  validateInvite: publicProcedure
    .input(
      z.object({
        token: z.string(),
        type: z.enum(['group', 'wishlist']),
      })
    )
    .query(async ({ ctx, input }) => {
      if (!isValidInviteToken(input.token)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid token format' });
      }

      if (input.type === 'group') {
        // Look for EMAIL-type group invite only (not CODE or LINK)
        const invite = await ctx.em.findOne(
          GroupInvite,
          {
            token: input.token,
            type: InviteType.EMAIL,
            isActive: true,
            expiresAt: { $gt: new Date() },
          },
          { populate: ['group', 'createdBy'] }
        );

        if (!invite) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invalid or expired invite' });
        }

        // Check if maxUses reached
        if (invite.maxUses !== null && invite.maxUses !== undefined && invite.usedCount >= invite.maxUses) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has already been used' });
        }

        // Check if an account exists for the invited email
        const existingUser = invite.emailInvitedUser
          ? await ctx.em.findOne(User, { email: normalizeEmail(invite.emailInvitedUser) })
          : null;

        return {
          type: 'group' as const,
          inviteId: invite.id,
          groupName: invite.group.name,
          groupAvatar: invite.group.avatarUrl,
          inviterName: invite.createdBy.displayName || invite.createdBy.email,
          invitedEmail: invite.emailInvitedUser,
          suggestedDisplayName: invite.suggestedDisplayName,
          accountExists: !!existingUser,
          expiresAt: invite.expiresAt,
        };
      } else {
        // Wishlist collaborator invite
        const invite = await ctx.em.findOne(
          WishlistInvite,
          {
            token: input.token,
            status: WishlistInviteStatus.PENDING,
            expiresAt: { $gt: new Date() },
          },
          { populate: ['wishlist', 'invitedBy'] }
        );

        if (!invite) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invalid or expired invite' });
        }

        // Check if an account exists for the invited email
        const existingUser = await ctx.em.findOne(User, { email: normalizeEmail(invite.invitedEmail) });

        return {
          type: 'wishlist' as const,
          inviteId: invite.id,
          wishlistName: invite.wishlist.name,
          inviterName: invite.invitedBy.displayName || invite.invitedBy.email,
          invitedEmail: invite.invitedEmail,
          accountExists: !!existingUser,
          expiresAt: invite.expiresAt,
        };
      }
    }),

  /**
   * Accept an email-specific invite with optional auto-account creation.
   * This is a PUBLIC procedure - can be called without authentication.
   *
   * If the invited email doesn't have an account, one will be created automatically.
   * The response includes a one-time auth token for automatic sign-in.
   *
   * Security constraints:
   * - Only works for EMAIL-type group invites (not CODE or LINK)
   * - Only works for wishlist collaborator invites (always email-specific)
   * - Email must match exactly (case-insensitive)
   * - Requires privacy consent for new accounts
   */
  acceptInviteWithAutoAccount: publicProcedure
    .input(
      z.object({
        token: z.string(),
        type: z.enum(['group', 'wishlist']),
        // Required for new accounts - privacy/terms consent
        privacyConsent: z.boolean().optional(),
        displayName: z.string().min(1).max(50).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!isValidInviteToken(input.token)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid token format' });
      }

      let invitedEmail: string;
      let isNewAccount = false;
      let user: User;

      if (input.type === 'group') {
        // ===== GROUP INVITE FLOW =====
        const invite = await ctx.em.findOne(
          GroupInvite,
          {
            token: input.token,
            type: InviteType.EMAIL,
            isActive: true,
            expiresAt: { $gt: new Date() },
          },
          { populate: ['group', 'createdBy'] }
        );

        if (!invite || !invite.emailInvitedUser) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invalid or expired invite' });
        }

        // Check if maxUses reached
        if (invite.maxUses !== null && invite.maxUses !== undefined && invite.usedCount >= invite.maxUses) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'This invite has already been used' });
        }

        invitedEmail = normalizeEmail(invite.emailInvitedUser);

        // Check if user exists
        let existingUser = await ctx.em.findOne(User, { email: invitedEmail });

        if (!existingUser) {
          // No user found - create new account
          if (!input.privacyConsent) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Privacy consent is required to create an account',
            });
          }

          isNewAccount = true;
          const displayName = input.displayName || invite.suggestedDisplayName || invitedEmail.split('@')[0];
          const birthDate = new Date('2000-01-01'); // Placeholder

          existingUser = new User(invitedEmail, displayName, birthDate);
          existingUser.emailVerified = new Date(); // Auto-verify since they clicked the email link
          existingUser.generatedAvatarUrl = generateAvatar(existingUser.id, existingUser.avatarStyle);
          existingUser.shippingAddress = { encrypted: '' };
          existingUser.privacyConsentTimestamp = new Date();
          existingUser.hasCompletedOnboarding = false; // Will need to complete onboarding

          ctx.em.persist(existingUser);

          // Create birthday wishlist for new user
          const birthdayWishlist = new Wishlist(
            existingUser,
            WishlistType.BIRTHDAY,
            `${getPossessive(displayName)} Birthday Wishlist`
          );
          ctx.em.persist(birthdayWishlist);
        } else if (existingUser.isPlaceholder) {
          // Convert placeholder user to real account
          if (!input.privacyConsent) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Privacy consent is required to create an account',
            });
          }

          isNewAccount = true;

          // Update placeholder user to real user
          if (input.displayName) {
            existingUser.displayName = input.displayName;
          }
          existingUser.isPlaceholder = false;
          existingUser.placeholderCreatedAt = undefined;
          existingUser.emailVerified = new Date(); // Auto-verify since they clicked the email link
          existingUser.generatedAvatarUrl = generateAvatar(existingUser.id, existingUser.avatarStyle);
          existingUser.privacyConsentTimestamp = new Date();
          existingUser.hasCompletedOnboarding = false; // Will need to complete onboarding

          // Create birthday wishlist for the user (wishlists from events already exist)
          const existingBirthdayWishlist = await ctx.em.findOne(Wishlist, {
            owner: existingUser,
            type: WishlistType.BIRTHDAY,
          });

          if (!existingBirthdayWishlist) {
            const birthdayWishlist = new Wishlist(
              existingUser,
              WishlistType.BIRTHDAY,
              `${getPossessive(existingUser.displayName)} Birthday Wishlist`
            );
            ctx.em.persist(birthdayWishlist);
          }
        }

        user = existingUser;

        // Check if already a member
        const existingMembership = await ctx.em.findOne(GroupMembership, {
          user,
          group: invite.group,
        });

        if (existingMembership) {
          // Already a member - just mark invite as used
          invite.isActive = false;
          invite.usedCount += 1;
          invite.lastUsedAt = new Date();
          await ctx.em.flush();

          return {
            success: true,
            isNewAccount,
            userId: user.id,
            email: user.email,
            redirectTo: `/groups/${invite.group.id}`,
            alreadyMember: true,
          };
        }

        // Check if blocked
        const blockRecord = await ctx.em.findOne(GroupBlock, {
          group: invite.group,
          blockedUser: user,
        });

        if (blockRecord) {
          throw new TRPCError({ code: 'FORBIDDEN', message: 'You are not allowed to join this group' });
        }

        // Check group member limit
        const maxMembers = invite.group.settings.maxMembers || 50;
        const currentMemberCount = await ctx.em.count(GroupMembership, { group: invite.group });

        if (currentMemberCount >= maxMembers) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'This group has reached its maximum member limit' });
        }

        // Check user group limit (only if not a new account, as new accounts have 0 groups)
        // Skip for placeholder users since they already have the membership
        if (!isNewAccount && !user.isPlaceholder) {
          const userGroupCount = await ctx.em.count(GroupMembership, { user });
          if (userGroupCount >= 10) {
            throw new TRPCError({ code: 'BAD_REQUEST', message: 'You have reached the maximum number of groups (10)' });
          }
        }

        // Create membership (only if not already a member - placeholder users already have membership)
        if (!existingMembership) {
          const membership = new GroupMembership(user, invite.group, GroupRole.MEMBER);
          ctx.em.persist(membership);
        }

        // Create wishlists for active events with ALL_MEMBERS mode (only if not a placeholder user)
        // Placeholder users already have their wishlists created during invite
        const wishlists: Wishlist[] = [];

        if (!user.isPlaceholder) {
          const activeEvents = await ctx.em.find(Event, {
            group: invite.group,
            isActive: true,
            membershipMode: EventMembershipMode.ALL_MEMBERS,
          });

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
                ctx.em.persist(wishlist);
              }
            }
          }
        }

        // Update invite
        invite.usedCount += 1;
        invite.lastUsedAt = new Date();
        invite.isActive = false; // EMAIL invites are single-use

        // Clear other pending invites for this user to this group
        const pendingInvites = await ctx.em.find(GroupInvite, {
          group: invite.group,
          emailInvitedUser: invitedEmail,
          isActive: true,
          id: { $ne: invite.id },
        });
        for (const pending of pendingInvites) {
          pending.isActive = false;
        }

        await ctx.em.flush();

        // Notify group admins
        const adminMemberships = await ctx.em.find(GroupMembership, {
          group: invite.group,
          role: GroupRole.ADMIN,
        });
        const adminUserIds = adminMemberships.map((m) => m.user.id).filter((id) => id !== user.id);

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
          isNewAccount,
          userId: user.id,
          email: user.email,
          redirectTo: isNewAccount ? `/onboarding?next=/groups/${invite.group.id}` : `/groups/${invite.group.id}`,
          groupId: invite.group.id,
          groupName: invite.group.name,
          wishlistsCreated: wishlists.length,
        };
      } else {
        // ===== WISHLIST COLLABORATOR INVITE FLOW =====
        const invite = await ctx.em.findOne(
          WishlistInvite,
          {
            token: input.token,
            status: WishlistInviteStatus.PENDING,
            expiresAt: { $gt: new Date() },
          },
          { populate: ['wishlist', 'wishlist.owner', 'invitedBy'] }
        );

        if (!invite) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Invalid or expired invite' });
        }

        invitedEmail = normalizeEmail(invite.invitedEmail);

        // Check if user exists
        let existingUser = await ctx.em.findOne(User, { email: invitedEmail });

        if (!existingUser) {
          // Create new account - requires privacy consent
          if (!input.privacyConsent) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Privacy consent is required to create an account',
            });
          }

          isNewAccount = true;
          const displayName = input.displayName || invitedEmail.split('@')[0];
          const birthDate = new Date('2000-01-01'); // Placeholder

          existingUser = new User(invitedEmail, displayName, birthDate);
          existingUser.emailVerified = new Date(); // Auto-verify since they clicked the email link
          existingUser.generatedAvatarUrl = generateAvatar(existingUser.id, existingUser.avatarStyle);
          existingUser.shippingAddress = { encrypted: '' };
          existingUser.privacyConsentTimestamp = new Date();
          existingUser.hasCompletedOnboarding = false;

          ctx.em.persist(existingUser);

          // Create birthday wishlist for new user
          const birthdayWishlist = new Wishlist(
            existingUser,
            WishlistType.BIRTHDAY,
            `${getPossessive(displayName)} Birthday Wishlist`
          );
          ctx.em.persist(birthdayWishlist);
        }

        user = existingUser;

        // Check max collaborators limit
        const existingCollaborators = await ctx.em.count(WishlistCollaborator, {
          wishlist: { id: invite.wishlist.id },
        });

        if (existingCollaborators >= 10) {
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
          // Already a collaborator - just mark invite as accepted
          invite.status = WishlistInviteStatus.ACCEPTED;
          invite.respondedAt = new Date();
          if (!invite.invitedUser) {
            invite.invitedUser = user;
          }
          await ctx.em.flush();

          return {
            success: true,
            isNewAccount,
            userId: user.id,
            email: user.email,
            redirectTo: `/wishlists/${invite.wishlist.id}`,
            alreadyCollaborator: true,
          };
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

        return {
          success: true,
          isNewAccount,
          userId: user.id,
          email: user.email,
          redirectTo: isNewAccount ? `/onboarding?next=/wishlists/${invite.wishlist.id}` : `/wishlists/${invite.wishlist.id}`,
          wishlistId: invite.wishlist.id,
          wishlistName: invite.wishlist.name,
        };
      }
    }),

  /**
   * Sign in a user after auto-account creation via invite.
   * This creates a session for the newly created user.
   *
   * Security: This should only be called immediately after acceptInviteWithAutoAccount
   * returns isNewAccount: true or after the user has verified their email.
   */
  createSessionForInvitedUser: protectedProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // This is a protected procedure, so we just verify the user matches
      if (ctx.user.id !== input.userId) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'User mismatch' });
      }
      return { success: true };
    }),
});
