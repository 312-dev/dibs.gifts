import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { verifyMobileToken, extractBearerToken } from '@/lib/auth/mobile-jwt';
import { devLog, devError, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';
import { getAvatarUrl } from '@/lib/utils/avatar';

/**
 * Get current user from mobile JWT token
 * GET /api/auth/mobile/me
 * Headers: Authorization: Bearer <token>
 * Returns: { user: { id, email, name, image } }
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = extractBearerToken(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'No authorization token provided' },
        { status: 401 }
      );
    }

    // Verify the JWT token
    const payload = await verifyMobileToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Fetch fresh user data from database
    const orm = await getORM();
    const em = orm.em.fork();

    const user = await em.findOne(User, { id: payload.userId });

    if (!user) {
      devLog('[MOBILE-AUTH] User not found for token:', payload.userId);
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if session version matches (invalidate if password changed)
    if (user.sessionVersion !== payload.sessionVersion) {
      devLog('[MOBILE-AUTH] Session invalidated - version mismatch for:', user.email);
      return NextResponse.json(
        { error: 'Session expired. Please log in again.' },
        { status: 401 }
      );
    }

    // Check if account is suspended
    if (user.suspendedAt) {
      devLog('[MOBILE-AUTH] User suspended:', user.email);
      return NextResponse.json(
        { error: 'Your account has been suspended' },
        { status: 403 }
      );
    }

    // Check if account is scheduled for deletion
    if (user.deletedAt) {
      devLog('[MOBILE-AUTH] User scheduled for deletion:', user.email);
      return NextResponse.json(
        { error: 'Your account is scheduled for deletion' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.displayName,
        image: getAvatarUrl(user),
      },
    });
  } catch (error) {
    devError('[MOBILE-AUTH] Error fetching user:', sanitizeErrorForLog(error));
    return NextResponse.json(
      { error: 'An error occurred' },
      { status: 500 }
    );
  }
}
