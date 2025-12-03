import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { User } from '@/entities/user/User.entity';
import { sendMagicLinkEmail } from '@/lib/email/smtp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, callbackUrl } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    const orm = await getORM();
    const em = orm.em.fork();

    // Check if user exists (we'll create if not when they click the link)
    const existingUser = await em.findOne(User, { email: normalizedEmail });

    // If user exists and is suspended, reject
    if (existingUser?.suspendedAt) {
      return NextResponse.json({ error: 'Account is suspended' }, { status: 403 });
    }

    // If user is scheduled for deletion, let them proceed (they can recover)
    // The magic link callback will handle account recovery

    // Generate the magic link URL
    // The callbackUrl should contain the authSessionId for mobile polling
    const baseUrl = process.env.NEXTAUTH_URL || 'https://dibgifts.com';
    const fullCallbackUrl = callbackUrl
      ? `${baseUrl}${callbackUrl.startsWith('/') ? callbackUrl : `/${callbackUrl}`}`
      : `${baseUrl}/dashboard`;

    // Create a verification token similar to NextAuth's flow
    // We use the same table that NextAuth uses for verification tokens
    const token = generateToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store the verification token
    const { VerificationToken } = await import('@/entities/auth/VerificationToken.entity');
    const verificationToken = em.create(VerificationToken, {
      identifier: normalizedEmail,
      token,
      expires,
    });
    await em.persistAndFlush(verificationToken);

    // Construct the magic link URL using our custom mobile callback
    const magicLinkUrl = `${baseUrl}/api/auth/callback/mobile-magic-link?callbackUrl=${encodeURIComponent(fullCallbackUrl)}&token=${token}&email=${encodeURIComponent(normalizedEmail)}`;

    // Send the magic link email
    const result = await sendMagicLinkEmail(normalizedEmail, magicLinkUrl);

    if (!result.success) {
      console.error('[mobile/magic-link] Failed to send email:', result.error);
      return NextResponse.json({ error: 'Failed to send magic link email' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[mobile/magic-link] Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Generate a secure random token
function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
