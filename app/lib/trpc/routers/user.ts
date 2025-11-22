import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../init';
import { User } from '../../../entities/user/User.entity';
import { Wishlist } from '../../../entities/wishlist/Wishlist.entity';
import { Item } from '../../../entities/item/Item.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { Reaction } from '../../../entities/reaction/Reaction.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { NotificationType } from '../../../entities/notification/Notification.entity';
import { encryptAddress, decryptAddress } from '../../utils/encryption';
import { generateAvatar } from '../../utils/avatar';
import { uploadImage } from '../../storage/local';
import { TRPCError } from '@trpc/server';
import { randomUUID } from 'crypto';

// All notification types that users can configure
const CONFIGURABLE_NOTIFICATION_TYPES = [
  NotificationType.GROUP_INVITE,
  NotificationType.NEW_MEMBER_JOINED,
  NotificationType.ITEM_CLAIMED,
  NotificationType.OFFLIST_IDEA_ADDED,
  NotificationType.ITEM_COMMENT,
  NotificationType.GROUP_DISBANDED,
  NotificationType.GROUP_DIB_FILLED,
  NotificationType.EVENT_STARTING,
  NotificationType.SUPER_ADMIN_ASSIGNED,
] as const;

// Default email preferences
const DEFAULT_EMAIL_ENABLED: NotificationType[] = [
  NotificationType.GROUP_INVITE,
  NotificationType.OFFLIST_IDEA_ADDED,
  NotificationType.GROUP_DISBANDED,
  NotificationType.EVENT_STARTING,
  NotificationType.SUPER_ADMIN_ASSIGNED,
];

// Notification types grouped by category
const NOTIFICATION_CATEGORIES: Record<string, NotificationType[]> = {
  Groups: [
    NotificationType.GROUP_INVITE,
    NotificationType.NEW_MEMBER_JOINED,
    NotificationType.GROUP_DISBANDED,
    NotificationType.SUPER_ADMIN_ASSIGNED,
  ],
  Wishlists: [
    NotificationType.OFFLIST_IDEA_ADDED,
    NotificationType.ITEM_CLAIMED,
    NotificationType.ITEM_COMMENT,
    NotificationType.GROUP_DIB_FILLED,
  ],
  Events: [
    NotificationType.EVENT_STARTING,
  ],
};

const addressSchema = z.object({
  street: z.string(),
  city: z.string(),
  state: z.string(),
  zipCode: z.string(),
  country: z.string(),
});

export const userRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user?.email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User email not found' });
    }
    const email = ctx.user.email;
    let user = await ctx.em.findOne(User, { email });

    if (!user) {
      // Auto-create user if they don't exist in MikroORM yet
      const displayName = ctx.user.name || email.split('@')[0];
      const birthDate = new Date('2000-01-01'); // Placeholder - user can update later

      user = new User(email, displayName, birthDate);

      // Generate default avatar with default style
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      await ctx.em.persistAndFlush(user);
    }

    return user;
  }),

  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { id: input.id });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Return basic display info only (no sensitive data like shipping address)
      return {
        id: user.id,
        displayName: user.displayName,
        customAvatarUrl: user.customAvatarUrl,
        generatedAvatarUrl: user.generatedAvatarUrl,
        giftPreferences: user.giftPreferences,
      };
    }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        displayName: z.string().optional(),
        birthDate: z.string().optional(), // ISO date string YYYY-MM-DD
        giftPreferences: z.string().optional(),
        customAvatarUrl: z.string().optional(),
        avatarStyle: z.enum(['thumbs', 'avataaars', 'bottts', 'lorelei']).optional(),
        themePreference: z.enum(['light', 'dark', 'system']).optional(),
        showAge: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      if (input.displayName !== undefined) user.displayName = input.displayName;
      if (input.birthDate !== undefined) user.birthDate = new Date(input.birthDate);
      if (input.avatarStyle !== undefined) {
        user.avatarStyle = input.avatarStyle;
        // Regenerate avatar with new style
        user.generatedAvatarUrl = generateAvatar(
          user.id,
          input.avatarStyle,
          user.avatarSeed
        );
      }
      if (input.giftPreferences !== undefined) user.giftPreferences = input.giftPreferences;
      if (input.customAvatarUrl !== undefined) user.customAvatarUrl = input.customAvatarUrl;
      if (input.themePreference !== undefined) user.themePreference = input.themePreference;
      if (input.showAge !== undefined) user.showAge = input.showAge;

      await ctx.em.persistAndFlush(user);
      return user;
    }),

  updateShippingAddress: protectedProcedure
    .input(addressSchema)
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      user.shippingAddress = encryptAddress(input);
      await ctx.em.persistAndFlush(user);
      return { success: true };
    }),

  getShippingAddress: protectedProcedure.query(async ({ ctx }) => {
    const email = ctx.user.email;
    if (!email) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Email not found' });

    let user = await ctx.em.findOne(User, { email });

    if (!user) {
      // Auto-create user if they don't exist
      const displayName = ctx.user.name || email.split('@')[0];
      const birthDate = new Date('2000-01-01');

      user = new User(email, displayName, birthDate);

      // Generate default avatar
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      await ctx.em.persistAndFlush(user);
    }

    return decryptAddress(user.shippingAddress);
  }),

  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // GDPR Deletion Logic - Full account and data deletion

    // 1. Check if user is sole Admin of any group
    const memberships = await ctx.em.find(
      GroupMembership,
      { user, role: GroupRole.ADMIN },
      { populate: ['group'] }
    );

    for (const membership of memberships) {
      // Check if there are other admins in the group
      const otherAdmins = await ctx.em.count(GroupMembership, {
        group: membership.group,
        role: GroupRole.ADMIN,
        user: { $ne: user.id },
      });

      if (otherAdmins === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `You are the sole Admin of group "${membership.group.name}". Please assign another Admin before deleting your account.`,
        });
      }
    }

    // 2. Delete all user's reactions
    const reactions = await ctx.em.find(Reaction, { user });
    await ctx.em.remove(reactions).flush();

    // 3. Delete all user's comments
    const comments = await ctx.em.find(Comment, { user });
    await ctx.em.remove(comments).flush();

    // 4. Release all user's dibs (individual and group)
    const dibs = await ctx.em.find(Dib, { user });
    await ctx.em.remove(dibs).flush();

    // 5. Delete all user's wishlists and their items
    const wishlists = await ctx.em.find(Wishlist, { owner: user });
    for (const wishlist of wishlists) {
      // Delete all items in the wishlist
      const items = await ctx.em.find(Item, { wishlist });
      await ctx.em.remove(items).flush();
    }
    await ctx.em.remove(wishlists).flush();

    // 6. Remove from all group memberships
    const allMemberships = await ctx.em.find(GroupMembership, { user });
    await ctx.em.remove(allMemberships).flush();

    // 7. Finally, delete the user
    await ctx.em.removeAndFlush(user);

    return { success: true };
  }),

  uploadAvatar: protectedProcedure
    .input(
      z.object({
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
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Convert base64 to buffer
      const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload original (uncropped) version for re-cropping later
      const originalUploaded = await uploadImage(buffer, 'avatar-original', input.filename);

      // Upload cropped version if crop area provided
      const croppedUploaded = await uploadImage(buffer, 'avatar', input.filename, input.cropArea);

      // Update user's avatar URLs
      user.customAvatarUrl = croppedUploaded.url;
      user.originalAvatarUrl = originalUploaded.url;
      await ctx.em.persistAndFlush(user);

      return { url: croppedUploaded.url, originalUrl: originalUploaded.url };
    }),

  removeCustomAvatar: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Remove custom avatar and original, user will fall back to generated avatar
    user.customAvatarUrl = undefined;
    user.originalAvatarUrl = undefined;
    await ctx.em.persistAndFlush(user);

    return { success: true };
  }),

  regenerateAvatar: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Generate a new random seed
    user.avatarSeed = randomUUID();

    // Regenerate avatar URL with new seed
    user.generatedAvatarUrl = generateAvatar(
      user.id,
      user.avatarStyle,
      user.avatarSeed
    );

    await ctx.em.persistAndFlush(user);

    return user;
  }),

  // ============================================
  // Notification Preferences
  // ============================================

  getNotificationPreferences: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Return current preferences or defaults
    const prefs = user.notificationPreferences ?? {
      email: DEFAULT_EMAIL_ENABLED,
      push: [], // Push not implemented yet
    };

    return {
      preferences: prefs,
      availableTypes: CONFIGURABLE_NOTIFICATION_TYPES,
      defaults: {
        email: DEFAULT_EMAIL_ENABLED,
        push: [],
      },
    };
  }),

  updateNotificationPreferences: protectedProcedure
    .input(
      z.object({
        email: z.array(z.nativeEnum(NotificationType)),
        push: z.array(z.nativeEnum(NotificationType)).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      user.notificationPreferences = {
        email: input.email,
        push: input.push ?? [],
      };

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  toggleEmailNotification: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(NotificationType),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Initialize preferences if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [...DEFAULT_EMAIL_ENABLED],
          push: [],
        };
      }

      const currentEmail = user.notificationPreferences.email;

      if (input.enabled) {
        // Add type if not already present
        if (!currentEmail.includes(input.type)) {
          user.notificationPreferences.email = [...currentEmail, input.type];
        }
      } else {
        // Remove type
        user.notificationPreferences.email = currentEmail.filter((t) => t !== input.type);
      }

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  disableAllEmailNotifications: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    user.notificationPreferences = {
      email: [],
      push: user.notificationPreferences?.push ?? [],
    };

    await ctx.em.persistAndFlush(user);

    return { success: true };
  }),

  resetNotificationPreferences: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    user.notificationPreferences = {
      email: [...DEFAULT_EMAIL_ENABLED],
      push: [],
    };

    await ctx.em.persistAndFlush(user);

    return { success: true, preferences: user.notificationPreferences };
  }),

  resetCategoryNotificationPreferences: protectedProcedure
    .input(z.object({ category: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      const categoryTypes = NOTIFICATION_CATEGORIES[input.category];
      if (!categoryTypes) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid category' });
      }

      // Initialize preferences if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [...DEFAULT_EMAIL_ENABLED],
          push: [],
        };
      }

      // Get current enabled types, excluding those in this category
      const otherCategoryTypes = user.notificationPreferences.email.filter(
        (type) => !categoryTypes.includes(type as NotificationType)
      );

      // Get default types for this category
      const defaultCategoryTypes = categoryTypes.filter((type) =>
        DEFAULT_EMAIL_ENABLED.includes(type)
      );

      // Combine: keep other categories as-is, reset this category to defaults
      user.notificationPreferences.email = [...otherCategoryTypes, ...defaultCategoryTypes];

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),
});
