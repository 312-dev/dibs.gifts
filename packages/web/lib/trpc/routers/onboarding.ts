import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { User } from '../../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../../entities/wishlist/Wishlist.entity';
import { encryptAddress } from '../../utils/encryption';
import { TRPCError } from '@trpc/server';
import { getPossessive } from '../../utils/wishlist-name';
import { validateBirthDateAge } from '@/shared/lib/date-utils';

const onboardingDataSchema = z.object({
  displayName: z.string().min(1, 'Display name is required'),
  birthDate: z.string().min(1, 'Birth date is required'),
  customAvatarUrl: z.string().optional(),
  giftPreferences: z.string().optional(),
  allowOfflistIdeas: z.boolean().default(true),
  // GDPR consent fields
  privacyConsent: z.boolean().optional(),
  emailConsent: z.boolean().optional(),
  shippingAddress: z.object({
    street: z.string().min(1, 'Street is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().min(1, 'State is required'),
    zipCode: z.string().min(1, 'Zip code is required'),
    country: z.string().min(1, 'Country is required'),
  }).optional(),
});

export const onboardingRouter = router({
  completeOnboarding: protectedProcedure
    .input(onboardingDataSchema)
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Validate birth date age
      const ageError = validateBirthDateAge(input.birthDate);
      if (ageError) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: ageError });
      }

      // Update user profile
      user.displayName = input.displayName;
      user.birthDate = new Date(input.birthDate);
      if (input.shippingAddress) {
        user.shippingAddress = encryptAddress(input.shippingAddress);
      }
      user.hasCompletedOnboarding = true;

      if (input.customAvatarUrl) user.customAvatarUrl = input.customAvatarUrl;
      if (input.giftPreferences) user.giftPreferences = input.giftPreferences;
      user.allowOfflistIdeas = input.allowOfflistIdeas;

      // Record GDPR consent timestamps
      const now = new Date();
      if (input.privacyConsent) {
        user.privacyConsentTimestamp = now;
      }
      if (input.emailConsent) {
        user.emailConsentTimestamp = now;
      }

      // Create birthday wishlist
      const birthdayWishlist = new Wishlist(
        user,
        WishlistType.BIRTHDAY,
        `${getPossessive(input.displayName)} Birthday Wishlist`
      );

      await ctx.em.persistAndFlush([user, birthdayWishlist]);
      return { success: true, user };
    }),

  checkOnboardingStatus: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user?.email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Not authenticated' });
    }

    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      // User doesn't exist in MikroORM yet, so they haven't completed onboarding
      return {
        hasCompletedOnboarding: false,
        email: ctx.user.email,
        displayName: ctx.user.name || ctx.user.email.split('@')[0],
        birthDate: null,
        hasShippingAddress: false,
      };
    }

    return {
      hasCompletedOnboarding: user.hasCompletedOnboarding,
      email: user.email,
      displayName: user.displayName,
      birthDate: user.birthDate,
      hasShippingAddress: !!user.shippingAddress?.encrypted,
    };
  }),
});
