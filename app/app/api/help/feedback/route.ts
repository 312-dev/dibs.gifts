import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { auth } from '@/lib/auth/auth-options';
import { ArticleFeedback } from '@/entities/article-feedback/ArticleFeedback.entity';
import { User } from '@/entities/user/User.entity';
import { sendEmail } from '@/lib/email/smtp';
import {
  enforceRateLimit,
  getClientIp,
  rateLimitConfigs,
} from '@/lib/trpc/middleware/rate-limit';

const SUPPORT_EMAIL = 'support@dibgifts.com';

export async function POST(request: NextRequest) {
  try {
    // Rate limit: 10 requests per hour per IP
    const orm = await getORM();
    const em = orm.em.fork();
    const clientIp = getClientIp(request.headers);

    try {
      await enforceRateLimit(em, clientIp, 'helpFeedback', rateLimitConfigs.helpFeedback);
    } catch {
      return NextResponse.json(
        { error: 'Too many feedback submissions. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { articleSlug, helpful, feedback } = body;

    // Validate required fields
    if (!articleSlug || typeof helpful !== 'boolean') {
      return NextResponse.json(
        { error: 'Article slug and helpful status are required' },
        { status: 400 }
      );
    }

    // Validate feedback if provided
    if (feedback && feedback.length > 2000) {
      return NextResponse.json(
        { error: 'Feedback is too long (max 2,000 characters)' },
        { status: 400 }
      );
    }

    const session = await auth();

    // Create feedback entry
    const articleFeedback = new ArticleFeedback(articleSlug, helpful);

    // Link to user if logged in
    if (session?.user?.id) {
      const user = await em.findOne(User, { id: session.user.id });
      if (user) {
        articleFeedback.user = user;
      }
    }

    // Store session ID for anonymous users (from cookie or generate)
    const sessionId = request.cookies.get('session-id')?.value;
    if (sessionId && !articleFeedback.user) {
      articleFeedback.sessionId = sessionId;
    }

    if (feedback) {
      articleFeedback.feedback = feedback;
    }

    await em.persistAndFlush(articleFeedback);

    // If unhelpful with feedback, send notification email
    if (!helpful && feedback) {
      const userInfo = session?.user?.email || 'Anonymous user';
      const textContent = `Article Feedback: Not Helpful

Article: ${articleSlug}
User: ${userInfo}

Feedback:
${feedback}

---
This feedback was submitted from the dib.gifts Help Center.`;

      await sendEmail({
        to: SUPPORT_EMAIL,
        subject: `[Help Feedback] "${articleSlug}" - User feedback received`,
        text: textContent,
      });
    }

    console.log('[HELP_FEEDBACK] Feedback recorded:', {
      articleSlug,
      helpful,
      hasFeedback: !!feedback,
      userId: session?.user?.id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[HELP_FEEDBACK] Error recording feedback:', error);
    return NextResponse.json(
      { error: 'Failed to record feedback' },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve feedback stats for an article
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const articleSlug = searchParams.get('slug');

    if (!articleSlug) {
      return NextResponse.json(
        { error: 'Article slug is required' },
        { status: 400 }
      );
    }

    const orm = await getORM();
    const em = orm.em.fork();

    // Count helpful and unhelpful feedback
    const helpfulCount = await em.count(ArticleFeedback, {
      articleSlug,
      helpful: true,
    });

    const unhelpfulCount = await em.count(ArticleFeedback, {
      articleSlug,
      helpful: false,
    });

    return NextResponse.json({
      articleSlug,
      helpful: helpfulCount,
      unhelpful: unhelpfulCount,
      total: helpfulCount + unhelpfulCount,
    });
  } catch (error) {
    console.error('[HELP_FEEDBACK] Error getting feedback stats:', error);
    return NextResponse.json(
      { error: 'Failed to get feedback stats' },
      { status: 500 }
    );
  }
}
