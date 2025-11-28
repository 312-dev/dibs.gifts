import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Event, EventMembershipMode, EventListMode, ConfettiStyle } from '../../../entities/event/Event.entity';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { Wishlist, WishlistType, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { WishlistCollaborator } from '../../../entities/wishlist/WishlistCollaborator.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { TRPCError } from '@trpc/server';
import { getAvatarUrl } from '../../utils/avatar';

export const eventRouter = router({
  getById: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        includeGroupMembers: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(
        Event,
        { id: input.id, isActive: true },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      // Build optional properties
      let sharedWishlistId: string | null = null;
      let sharedWishlistName: string | null = null;
      let collaborators: Array<{ id: string; displayName: string; avatarUrl: string | null }> = [];
      let members: Array<{
        id: string;
        displayName: string | null;
        email: string;
        avatarUrl: string | null;
        perGroupDisplayName: string | null | undefined;
        perGroupAvatarUrl: string | null | undefined;
        role: string;
        joinedAt: Date;
      }> = [];

      // For SINGLE_SHARED_LIST events, include collaborator info
      if (event.listMode === EventListMode.SINGLE_SHARED_LIST) {
        // Get the single wishlist for this event
        const sharedWishlist = await ctx.em.findOne(Wishlist, {
          event: { id: event.id },
          status: WishlistStatus.ACTIVE,
        });

        if (sharedWishlist) {
          // Get collaborators
          const wishlistCollaborators = await ctx.em.find(
            WishlistCollaborator,
            { wishlist: sharedWishlist },
            { populate: ['user'] }
          );

          sharedWishlistId = sharedWishlist.id;
          sharedWishlistName = sharedWishlist.name;
          collaborators = wishlistCollaborators.map((c) => ({
            id: c.user.id,
            displayName: c.user.displayName ?? c.user.email,
            avatarUrl: getAvatarUrl(c.user),
          }));
        }
      }

      // If includeGroupMembers is true, fetch all group members
      if (input.includeGroupMembers) {
        const memberships = await ctx.em.find(
          GroupMembership,
          { group: { id: event.group.id } },
          {
            populate: ['user'],
            orderBy: [
              { role: 'DESC' }, // ADMIN before MEMBER
              { joinedAt: 'ASC' }, // Earlier members first within same role
            ],
          }
        );

        members = memberships.map((membership) => ({
          id: membership.user.id,
          displayName: membership.user.displayName,
          email: membership.user.email,
          avatarUrl: getAvatarUrl(membership.user),
          perGroupDisplayName: membership.perGroupDisplayName,
          perGroupAvatarUrl: membership.perGroupAvatarUrl,
          role: membership.role,
          joinedAt: membership.joinedAt,
        }));
      }

      return {
        id: event.id,
        name: event.name,
        description: event.description,
        icon: event.icon,
        startDate: event.startDate,
        endDate: event.endDate,
        membershipMode: event.membershipMode,
        listMode: event.listMode,
        showSpendingRatioBar: event.showSpendingRatioBar,
        confettiStyle: event.confettiStyle,
        isActive: event.isActive,
        createdAt: event.createdAt,
        group: {
          id: event.group.id,
          name: event.group.name,
          bannerUrl: event.group.bannerUrl,
        },
        createdById: event.createdBy?.id ?? null,
        createdByDisplayName: event.createdBy?.displayName ?? event.createdBy?.email ?? null,
        sharedWishlistId,
        sharedWishlistName,
        collaborators,
        members,
      };
    }),

  listByGroup: protectedProcedure
    .input(z.object({ groupId: z.string(), includeStats: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
      // Security: Verify user is a member of the group before listing events
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { email: ctx.user.email },
        group: { id: input.groupId },
      });

      if (!membership) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You must be a member of this group to view its events',
        });
      }

      const events = await ctx.em.find(
        Event,
        { group: { id: input.groupId }, isActive: true },
        { populate: ['group'] }
      );

      // If includeStats is true, fetch wishlist count and wishlist owners for each event
      if (input.includeStats) {
        const eventsWithStats = await Promise.all(
          events.map(async (event) => {
            // Get all active wishlists for this event
            const wishlists = await ctx.em.find(
              Wishlist,
              {
                event: { id: event.id },
                status: WishlistStatus.ACTIVE
              },
              { populate: ['owner'] }
            );

            // Get unique owners (wishlist owners)
            const owners = wishlists.map((wishlist) => ({
              id: wishlist.owner.id,
              displayName: wishlist.owner.displayName,
              email: wishlist.owner.email,
              avatarUrl: getAvatarUrl(wishlist.owner),
              perGroupDisplayName: null, // Wishlists don't have per-group overrides
              perGroupAvatarUrl: null,
            }));

            // Count total items across all active wishlists for this event
            // EXCLUDING items from the current user's own wishlists (to not reveal dib info)
            const itemCount = await ctx.em.count(Item, {
              wishlist: {
                event: { id: event.id },
                status: WishlistStatus.ACTIVE,
                owner: { id: { $ne: ctx.user.id } }
              }
            });

            // Count items that have at least one dib
            // EXCLUDING items from the current user's own wishlists (to not reveal that their items were dibbed)
            const dibbedItemCount = await ctx.em.count(Item, {
              wishlist: {
                event: { id: event.id },
                status: WishlistStatus.ACTIVE,
                owner: { id: { $ne: ctx.user.id } }
              },
              dibs: { $some: {} }
            });

            return {
              ...event,
              listCount: wishlists.length, // Number of wishlists/lists in this event
              wishCount: itemCount, // Total number of items/wishes across all lists
              dibbedCount: dibbedItemCount, // Number of items that have been dibbed
              members: owners, // All owners - AvatarStack handles display limit
            };
          })
        );

        return eventsWithStats;
      }

      return events;
    }),

  create: protectedProcedure
    .input(
      z.object({
        groupId: z.string(),
        name: z.string(),
        description: z.string().optional(),
        icon: z.string().optional(),
        startDate: z.coerce.date().refine(
          (date) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return date >= today;
          },
          { message: 'Event start date cannot be in the past' }
        ),
        endDate: z.coerce.date().optional(),
        membershipMode: z.enum(['ALL_MEMBERS', 'SELECTED_USERS']),
        listMode: z.enum(['ONE_LIST_PER_MEMBER', 'SINGLE_SHARED_LIST']).default('ONE_LIST_PER_MEMBER'),
        selectedUserIds: z.array(z.string()).optional(),
        collaboratorIds: z.array(z.string()).optional(), // For SINGLE_SHARED_LIST mode
      })
    )
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify user is a group member
      const user = await ctx.em.findOne(User, { id: ctx.user.id });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: input.groupId },
        user: { id: ctx.user.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You must be a group member to create events' });
      }

      // Check if user can create events (admin or allowMemberEventCreation is enabled)
      const isAdmin = membership.role === GroupRole.ADMIN;
      const canCreateEvents = isAdmin || group.settings?.allowMemberEventCreation === true;
      if (!canCreateEvents) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can create events' });
      }

      const event = new Event(group, input.name, input.startDate);
      if (input.description) event.description = input.description;
      if (input.icon) event.icon = input.icon;
      if (input.endDate) event.endDate = input.endDate;
      event.membershipMode = input.membershipMode as EventMembershipMode;
      event.listMode = input.listMode as EventListMode;
      event.createdBy = user;

      const wishlists: Wishlist[] = [];
      const collaborators: WishlistCollaborator[] = [];

      if (input.listMode === 'SINGLE_SHARED_LIST') {
        // Create a single shared wishlist owned by the event creator
        const sharedWishlist = new Wishlist(user, WishlistType.EVENT, input.name);
        sharedWishlist.event = event;
        wishlists.push(sharedWishlist);

        // Add collaborators if specified
        if (input.collaboratorIds && input.collaboratorIds.length > 0) {
          const collaboratorUsers = await ctx.em.find(User, { id: { $in: input.collaboratorIds } });
          for (const collaboratorUser of collaboratorUsers) {
            // Don't add the creator as a collaborator (they're already the owner)
            if (collaboratorUser.id !== user.id) {
              const collab = new WishlistCollaborator(sharedWishlist, collaboratorUser, user);
              collaborators.push(collab);
            }
          }
        }
      } else if (input.membershipMode === 'ALL_MEMBERS') {
        // Get all current group members
        const memberships = await ctx.em.find(
          GroupMembership,
          { group: { id: input.groupId } },
          { populate: ['user'] }
        );

        // Create an event-specific wishlist for each member
        for (const membership of memberships) {
          const wishlist = new Wishlist(membership.user, WishlistType.EVENT, input.name);
          wishlist.event = event;
          wishlists.push(wishlist);
        }
      } else if (input.membershipMode === 'SELECTED_USERS' && input.selectedUserIds) {
        // Create wishlists only for selected users
        const users = await ctx.em.find(User, { id: { $in: input.selectedUserIds } });

        for (const u of users) {
          const wishlist = new Wishlist(u, WishlistType.EVENT, input.name);
          wishlist.event = event;
          wishlists.push(wishlist);
        }
      }

      await ctx.em.persistAndFlush([event, ...wishlists, ...collaborators]);
      return event;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        description: z.string().optional(),
        icon: z.string().optional(),
        startDate: z.coerce.date().optional(),
        endDate: z.coerce.date().optional(),
        showSpendingRatioBar: z.boolean().optional(),
        confettiStyle: z.enum(['none', 'confetti-pink', 'confetti-blue', 'confetti-multi', 'snowfall', 'leaves']).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(Event, { id: input.id }, { populate: ['group'] });
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify user can modify events (only admins can modify events)
      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: event.group.id },
        user: { id: ctx.user.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You must be a group member' });
      }
      if (membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can modify events' });
      }

      if (input.name) event.name = input.name;
      if (input.description !== undefined) event.description = input.description;
      if (input.icon !== undefined) event.icon = input.icon;
      if (input.startDate) event.startDate = input.startDate;
      if (input.endDate !== undefined) event.endDate = input.endDate;
      if (input.showSpendingRatioBar !== undefined) event.showSpendingRatioBar = input.showSpendingRatioBar;
      if (input.confettiStyle !== undefined) event.confettiStyle = input.confettiStyle as ConfettiStyle;

      await ctx.em.persistAndFlush(event);
      return event;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(Event, { id: input.id }, { populate: ['group'] });
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify user can delete events (only admins can delete events)
      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: event.group.id },
        user: { id: ctx.user.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You must be a group member' });
      }
      if (membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can delete events' });
      }

      event.deletedAt = new Date();
      event.isActive = false;

      await ctx.em.persistAndFlush(event);
      return { success: true };
    }),

  addUserWishlist: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId, isActive: true },
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify user is group admin
      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: event.group.id },
        user: { id: ctx.user.id },
      });
      if (!membership || membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can manage event wishlists' });
      }

      // Verify target user is a member of the group
      const targetMembership = await ctx.em.findOne(GroupMembership, {
        group: { id: event.group.id },
        user: { id: input.userId },
      });
      if (!targetMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User is not a member of this group' });
      }

      // Check if wishlist already exists for this user and event
      const existingWishlist = await ctx.em.findOne(Wishlist, {
        event: { id: input.eventId },
        owner: { id: input.userId },
      });
      if (existingWishlist) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User already has a wishlist for this event' });
      }

      // Create the wishlist
      const user = await ctx.em.findOne(User, { id: input.userId });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlist = new Wishlist(user, WishlistType.EVENT, event.name);
      wishlist.event = event;

      await ctx.em.persistAndFlush(wishlist);
      return wishlist;
    }),

  removeUserWishlist: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId, isActive: true },
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify user is group admin
      const membership = await ctx.em.findOne(GroupMembership, {
        group: { id: event.group.id },
        user: { id: ctx.user.id },
      });
      if (!membership || membership.role !== GroupRole.ADMIN) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only group admins can manage event wishlists' });
      }

      // Find and delete the wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: input.eventId },
        owner: { id: input.userId },
      });
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      await ctx.em.removeAndFlush(wishlist);
      return { success: true };
    }),
});
