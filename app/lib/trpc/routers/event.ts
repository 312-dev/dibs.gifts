import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Event } from '../../../entities/event/Event.entity';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Wishlist, WishlistType } from '../../../entities/wishlist/Wishlist.entity';
import { Item } from '../../../entities/item/Item.entity';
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
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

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

        const members = memberships.map((membership) => ({
          id: membership.user.id,
          displayName: membership.user.displayName,
          email: membership.user.email,
          avatarUrl: getAvatarUrl(membership.user),
          perGroupDisplayName: membership.perGroupDisplayName,
          perGroupAvatarUrl: membership.perGroupAvatarUrl,
          role: membership.role,
          joinedAt: membership.joinedAt,
        }));

        return {
          ...event,
          members,
        };
      }

      return event;
    }),

  listByGroup: protectedProcedure
    .input(z.object({ groupId: z.string(), includeStats: z.boolean().optional() }))
    .query(async ({ ctx, input }) => {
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
                status: 'ACTIVE'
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
            const itemCount = await ctx.em.count(Item, {
              wishlist: {
                event: { id: event.id },
                status: 'ACTIVE'
              }
            });

            return {
              ...event,
              listCount: wishlists.length, // Number of wishlists/lists in this event
              wishCount: itemCount, // Total number of items/wishes across all lists
              members: owners.slice(0, 5), // First 5 owners for avatar stack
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
        startDate: z.date(),
        endDate: z.date().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const group = await ctx.em.findOne(Group, { id: input.groupId });
      if (!group) throw new TRPCError({ code: 'NOT_FOUND' });

      const event = new Event(group, input.name, input.startDate);
      if (input.endDate) event.endDate = input.endDate;

      // Get all current group members
      const memberships = await ctx.em.find(
        GroupMembership,
        { group: { id: input.groupId } },
        { populate: ['user'] }
      );

      // Create an event-specific wishlist for each member
      const wishlists: Wishlist[] = [];
      for (const membership of memberships) {
        const wishlist = new Wishlist(membership.user, WishlistType.EVENT, input.name);
        wishlist.event = event;
        wishlists.push(wishlist);
      }

      await ctx.em.persistAndFlush([event, ...wishlists]);
      return event;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(Event, { id: input.id });
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      if (input.name) event.name = input.name;
      if (input.startDate) event.startDate = input.startDate;
      if (input.endDate !== undefined) event.endDate = input.endDate;

      await ctx.em.persistAndFlush(event);
      return event;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(Event, { id: input.id });
      if (!event) throw new TRPCError({ code: 'NOT_FOUND' });

      event.deletedAt = new Date();
      event.isActive = false;

      await ctx.em.persistAndFlush(event);
      return { success: true };
    }),
});
