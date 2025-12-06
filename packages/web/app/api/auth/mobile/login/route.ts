import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { LoginHistory, LoginMethod } from '@/entities/user/LoginHistory.entity';
import { createMobileToken } from '@/lib/auth/mobile-jwt';
import { devLog, devError, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';
import { getAvatarUrl } from '@/lib/utils/avatar';

/**
 * Mobile login endpoint
 * POST /api/auth/mobile/login
 * Body: { email: string, password: string }
 * Returns: { token: string, user: { id, email, name, image } }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const orm = await getORM();
    const em = orm.em.fork();

    const user = await em.findOne(User, { email: normalizedEmail });

    if (!user || !user.passwordHash) {
      devLog('[MOBILE-AUTH] Login failed - user not found or no password:', normalizedEmail);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check if account is suspended
    if (user.suspendedAt) {
      devLog('[MOBILE-AUTH] Login blocked - account suspended:', normalizedEmail);
      await recordLoginHistory(em, user, request, false, 'Account suspended');
      return NextResponse.json(
        { error: 'Your account has been suspended. Please contact support.' },
        { status: 403 }
      );
    }

    // Check if account is scheduled for deletion
    if (user.deletedAt) {
      devLog('[MOBILE-AUTH] Login blocked - account scheduled for deletion:', normalizedEmail);
      await recordLoginHistory(em, user, request, false, 'Account scheduled for deletion');
      return NextResponse.json(
        { error: 'Your account is scheduled for deletion. Please log in via web to cancel.' },
        { status: 403 }
      );
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      devLog('[MOBILE-AUTH] Login failed - invalid password:', normalizedEmail);
      await recordLoginHistory(em, user, request, false, 'Invalid password');
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Create JWT token
    const token = await createMobileToken({
      userId: user.id,
      email: user.email,
      sessionVersion: user.sessionVersion,
    });

    // Record successful login
    await recordLoginHistory(em, user, request, true);

    devLog('[MOBILE-AUTH] Login successful:', normalizedEmail);

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.displayName,
        image: getAvatarUrl(user),
      },
    });
  } catch (error) {
    devError('[MOBILE-AUTH] Login error:', sanitizeErrorForLog(error));
    return NextResponse.json(
      { error: 'An error occurred during login' },
      { status: 500 }
    );
  }
}

/**
 * Record login attempt in history
 */
async function recordLoginHistory(
  em: ReturnType<Awaited<ReturnType<typeof getORM>>['em']['fork']>,
  user: User,
  request: NextRequest,
  success: boolean,
  failureReason?: string
): Promise<void> {
  try {
    const ipAddress =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      '0.0.0.0';
    const userAgent = request.headers.get('user-agent') || 'Unknown';

    const loginHistory = new LoginHistory(user, ipAddress, userAgent, LoginMethod.PASSWORD);
    loginHistory.success = success;
    loginHistory.failureReason = failureReason;

    // Mark as mobile login
    loginHistory.deviceType = 'mobile';
    loginHistory.browser = 'Mobile App';

    // Detect OS from user agent
    if (/Android/i.test(userAgent)) {
      loginHistory.os = 'Android';
    } else if (/iOS|iPhone|iPad/i.test(userAgent)) {
      loginHistory.os = 'iOS';
    }

    await em.persistAndFlush(loginHistory);
  } catch (error) {
    devError('[MOBILE-AUTH] Failed to record login history:', sanitizeErrorForLog(error));
  }
}
