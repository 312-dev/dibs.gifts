import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email/smtp';
import { generateSupportRequestEmail } from '@/lib/email/templates/support-request-email';
import { getORM } from '@/lib/db/orm';
import {
  enforceRateLimit,
  getClientIp,
  rateLimitConfigs,
} from '@/lib/trpc/middleware/rate-limit';

const SUPPORT_EMAIL = 'support@dibgifts.com';

export async function POST(request: NextRequest) {
  try {
    // Rate limit: 3 requests per hour per IP
    const orm = await getORM();
    const em = orm.em.fork();
    const clientIp = getClientIp(request.headers);

    try {
      await enforceRateLimit(em, clientIp, 'supportRequest', rateLimitConfigs.supportRequest);
    } catch {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name, email, subject, message, fromArticle } = body;

    // Validate required fields
    if (!email || !subject || !message) {
      return NextResponse.json(
        { error: 'Email, subject, and message are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please provide a valid email address' },
        { status: 400 }
      );
    }

    // Validate subject
    const validSubjects = ['bug', 'feature', 'account', 'other'];
    if (!validSubjects.includes(subject)) {
      return NextResponse.json(
        { error: 'Invalid subject category' },
        { status: 400 }
      );
    }

    // Validate message length
    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Please provide more detail in your message' },
        { status: 400 }
      );
    }

    if (message.length > 10000) {
      return NextResponse.json(
        { error: 'Message is too long (max 10,000 characters)' },
        { status: 400 }
      );
    }

    // Generate email content
    const { text, html } = generateSupportRequestEmail({
      name,
      email,
      subject,
      message,
      fromArticle,
    });

    // Map subject to email subject line
    const subjectLines: Record<string, string> = {
      bug: '[Bug Report]',
      feature: '[Feature Request]',
      account: '[Account Help]',
      other: '[Question]',
    };

    const emailSubject = `${subjectLines[subject]} Support request from ${name || email}`;

    // Send email to support
    const result = await sendEmail({
      to: SUPPORT_EMAIL,
      subject: emailSubject,
      text,
      html,
    });

    if (!result.success) {
      console.error('[SUPPORT] Failed to send support email:', result.error);
      return NextResponse.json(
        { error: 'Failed to send message. Please try again or email us directly.' },
        { status: 500 }
      );
    }

    console.log('[SUPPORT] Support request sent successfully:', {
      from: email,
      subject,
      messageId: result.messageId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[SUPPORT] Error processing support request:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again later.' },
      { status: 500 }
    );
  }
}
