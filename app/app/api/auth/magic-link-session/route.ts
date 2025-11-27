import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { MagicLinkSession, MagicLinkSessionStatus } from '@/entities/auth/MagicLinkSession.entity';

const SESSION_EXPIRY_MINUTES = 15;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, authSessionId } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    if (!authSessionId || typeof authSessionId !== 'string') {
      return NextResponse.json({ error: 'Auth session ID is required' }, { status: 400 });
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(authSessionId)) {
      return NextResponse.json({ error: 'Invalid auth session ID format' }, { status: 400 });
    }

    const orm = await getORM();
    const em = orm.em.fork();

    // Check if session already exists
    const existing = await em.findOne(MagicLinkSession, { id: authSessionId });
    if (existing) {
      return NextResponse.json({ error: 'Session already exists' }, { status: 409 });
    }

    // Create new magic link session
    const session = em.create(MagicLinkSession, {
      id: authSessionId,
      email: email.toLowerCase().trim(),
      status: MagicLinkSessionStatus.PENDING,
      expires: new Date(Date.now() + SESSION_EXPIRY_MINUTES * 60 * 1000),
      createdAt: new Date(),
    });

    await em.persistAndFlush(session);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[magic-link-session] Error creating session:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
