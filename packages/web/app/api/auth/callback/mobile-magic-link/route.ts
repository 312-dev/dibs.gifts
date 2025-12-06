import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { VerificationToken } from '@/entities/auth/VerificationToken.entity';
import { MagicLinkSession, MagicLinkSessionStatus } from '@/entities/auth/MagicLinkSession.entity';
import { Wishlist, WishlistType } from '@/entities/wishlist/Wishlist.entity';
import { getPossessive } from '@/lib/utils/wishlist-name';
import { generateAvatar } from '@/lib/utils/avatar';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const email = searchParams.get('email');
    const callbackUrl = searchParams.get('callbackUrl');

    if (!token || !email) {
      return NextResponse.redirect(new URL('/auth/error?error=InvalidLink', request.url));
    }

    const normalizedEmail = email.toLowerCase().trim();

    const orm = await getORM();
    const em = orm.em.fork();

    // Find and validate the verification token
    const verificationToken = await em.findOne(VerificationToken, {
      identifier: normalizedEmail,
      token,
    });

    if (!verificationToken) {
      console.error('[mobile-magic-link] Token not found for email:', normalizedEmail);
      return NextResponse.redirect(new URL('/auth/error?error=InvalidToken', request.url));
    }

    // Check if token is expired
    if (verificationToken.expires < new Date()) {
      // Clean up expired token
      await em.removeAndFlush(verificationToken);
      console.error('[mobile-magic-link] Token expired for email:', normalizedEmail);
      return NextResponse.redirect(new URL('/auth/error?error=TokenExpired', request.url));
    }

    // Find or create user
    let user = await em.findOne(User, { email: normalizedEmail });

    if (!user) {
      // Create new user with required fields
      const displayName = normalizedEmail.split('@')[0];
      const birthDate = new Date('2000-01-01'); // Placeholder - user can update later

      user = new User(normalizedEmail, displayName, birthDate);
      user.emailVerified = new Date();
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      await em.persistAndFlush(user);

      // Create birthday wishlist for new user
      const birthdayWishlist = new Wishlist(
        user,
        WishlistType.BIRTHDAY,
        `${getPossessive(user.displayName || 'User')} Birthday Wishlist`
      );
      await em.persistAndFlush(birthdayWishlist);

      console.log('[mobile-magic-link] Created new user:', normalizedEmail);
    } else {
      // Check if account is suspended
      if (user.suspendedAt) {
        await em.removeAndFlush(verificationToken);
        return NextResponse.redirect(new URL('/auth/error?error=AccountSuspended', request.url));
      }

      // If account was scheduled for deletion, recover it
      if (user.deletedAt) {
        user.deletedAt = undefined;
        await em.flush();
        console.log('[mobile-magic-link] Recovered account for:', normalizedEmail);
      }

      // Update email verified if not set
      if (!user.emailVerified) {
        user.emailVerified = new Date();
        await em.flush();
      }
    }

    // Delete the used verification token
    await em.removeAndFlush(verificationToken);

    // Extract authSessionId from callbackUrl and mark magic link session as completed
    if (callbackUrl) {
      try {
        const callbackUrlObj = new URL(callbackUrl);
        const authSessionId = callbackUrlObj.searchParams.get('authSessionId');

        if (authSessionId) {
          const magicLinkSession = await em.findOne(MagicLinkSession, { id: authSessionId });

          if (magicLinkSession && magicLinkSession.status === MagicLinkSessionStatus.PENDING) {
            magicLinkSession.status = MagicLinkSessionStatus.COMPLETED;
            magicLinkSession.email = normalizedEmail;
            await em.flush();
            console.log('[mobile-magic-link] Marked session as completed:', authSessionId);
          }

          // Redirect to success page for mobile
          return NextResponse.redirect(
            new URL(`/auth/pwa-success?authSessionId=${authSessionId}`, request.url)
          );
        }
      } catch (e) {
        console.error('[mobile-magic-link] Error parsing callbackUrl:', e);
      }
    }

    // Default redirect to dashboard if no authSessionId
    return NextResponse.redirect(new URL('/dashboard', request.url));
  } catch (error) {
    console.error('[mobile-magic-link] Error:', error);
    return NextResponse.redirect(new URL('/auth/error?error=ServerError', request.url));
  }
}
