import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getORM } from '@/lib/db/orm';
import { Event } from '@/entities/event/Event.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { NotificationService } from '@/lib/services/notification.service';
import { sanitizeErrorForClient, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';
import { formatDateUTC } from '@/shared/lib/date-utils';

/**
 * Cron endpoint to send event reminder notifications.
 *
 * Sends reminders:
 * - 7 days before the event
 * - 1 day before the event
 *
 * This should be called daily by an external cron service (e.g., GitHub Actions)
 *
 * Security: Requires CRON_SECRET header to match environment variable
 */
export async function POST(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error('[CRON] CRON_SECRET environment variable is not set');
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    );
  }

  // Use timing-safe comparison to prevent timing attacks
  const expectedHeader = `Bearer ${cronSecret}`;
  const authHeaderBuffer = Buffer.from(authHeader || '');
  const expectedBuffer = Buffer.from(expectedHeader);

  if (
    authHeaderBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(authHeaderBuffer, expectedBuffer)
  ) {
    console.error('[CRON] Unauthorized cron request');
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // Calculate target dates
    const sevenDaysFromNow = new Date(todayUTC);
    sevenDaysFromNow.setUTCDate(sevenDaysFromNow.getUTCDate() + 7);

    const oneDayFromNow = new Date(todayUTC);
    oneDayFromNow.setUTCDate(oneDayFromNow.getUTCDate() + 1);

    let totalEventsProcessed = 0;
    let total7DayReminders = 0;
    let total1DayReminders = 0;
    let totalNotificationsSent = 0;
    const errors: string[] = [];

    // Find events needing 7-day reminders
    const eventsFor7DayReminder = await em.find(
      Event,
      {
        isActive: true,
        startDate: sevenDaysFromNow,
        reminderSent7Days: false,
      },
      { populate: ['group'] }
    );

    // Find events needing 1-day reminders
    const eventsFor1DayReminder = await em.find(
      Event,
      {
        isActive: true,
        startDate: oneDayFromNow,
        reminderSent1Day: false,
      },
      { populate: ['group'] }
    );

    // Process 7-day reminders
    for (const event of eventsFor7DayReminder) {
      try {
        const memberships = await em.find(
          GroupMembership,
          { group: { id: event.group.id } },
          { populate: ['user'] }
        );

        const memberUserIds = memberships.map(m => m.user.id);

        if (memberUserIds.length > 0) {
          const notifications = await NotificationService.notifyEventStarting(
            em,
            memberUserIds,
            event.name,
            formatDateUTC(event.startDate, { month: 'short', day: 'numeric' }),
            event.group.name,
            event.id,
            '7day'
          );

          totalNotificationsSent += notifications.length;
          total7DayReminders++;

          console.log(
            `[CRON] Sent 7-day reminder for event "${event.name}" to ${notifications.length} members`
          );
        }

        // Mark reminder as sent
        event.reminderSent7Days = true;
        await em.flush();
        totalEventsProcessed++;
      } catch (error) {
        errors.push(`Failed to send 7-day reminder for event ${event.id}`);
        console.error(`[CRON] Error sending 7-day reminder:`, sanitizeErrorForLog(error));
      }
    }

    // Process 1-day reminders
    for (const event of eventsFor1DayReminder) {
      try {
        const memberships = await em.find(
          GroupMembership,
          { group: { id: event.group.id } },
          { populate: ['user'] }
        );

        const memberUserIds = memberships.map(m => m.user.id);

        if (memberUserIds.length > 0) {
          const notifications = await NotificationService.notifyEventStarting(
            em,
            memberUserIds,
            event.name,
            formatDateUTC(event.startDate, { month: 'short', day: 'numeric' }),
            event.group.name,
            event.id,
            '1day'
          );

          totalNotificationsSent += notifications.length;
          total1DayReminders++;

          console.log(
            `[CRON] Sent 1-day reminder for event "${event.name}" to ${notifications.length} members`
          );
        }

        // Mark reminder as sent
        event.reminderSent1Day = true;
        await em.flush();
        totalEventsProcessed++;
      } catch (error) {
        errors.push(`Failed to send 1-day reminder for event ${event.id}`);
        console.error(`[CRON] Error sending 1-day reminder:`, sanitizeErrorForLog(error));
      }
    }

    return NextResponse.json({
      success: true,
      message: `Processed ${totalEventsProcessed} events`,
      stats: {
        eventsProcessed: totalEventsProcessed,
        sevenDayReminders: total7DayReminders,
        oneDayReminders: total1DayReminders,
        notificationsSent: totalNotificationsSent,
      },
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('[CRON] Error in event reminder job:', sanitizeErrorForLog(error));
    return NextResponse.json(
      {
        success: false,
        error: sanitizeErrorForClient(error),
      },
      { status: 500 }
    );
  }
}

// GET for health check / status
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error('[CRON] CRON_SECRET environment variable is not set');
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    );
  }

  // Use timing-safe comparison to prevent timing attacks
  const expectedHeader = `Bearer ${cronSecret}`;
  const authHeaderBuffer = Buffer.from(authHeader || '');
  const expectedBuffer = Buffer.from(expectedHeader);

  if (
    authHeaderBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(authHeaderBuffer, expectedBuffer)
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // Calculate target dates
    const sevenDaysFromNow = new Date(todayUTC);
    sevenDaysFromNow.setUTCDate(sevenDaysFromNow.getUTCDate() + 7);

    const oneDayFromNow = new Date(todayUTC);
    oneDayFromNow.setUTCDate(oneDayFromNow.getUTCDate() + 1);

    // Count events needing reminders
    const [eventsFor7Day, eventsFor1Day, totalActiveEvents] = await Promise.all([
      em.count(Event, {
        isActive: true,
        startDate: sevenDaysFromNow,
        reminderSent7Days: false,
      }),
      em.count(Event, {
        isActive: true,
        startDate: oneDayFromNow,
        reminderSent1Day: false,
      }),
      em.count(Event, { isActive: true }),
    ]);

    return NextResponse.json({
      success: true,
      status: 'healthy',
      totalActiveEvents,
      pendingReminders: {
        sevenDay: eventsFor7Day,
        oneDay: eventsFor1Day,
      },
      targetDates: {
        sevenDaysFromNow: sevenDaysFromNow.toISOString(),
        oneDayFromNow: oneDayFromNow.toISOString(),
      },
    });
  } catch (error) {
    console.error('[CRON] Error in event reminder status check:', sanitizeErrorForLog(error));
    return NextResponse.json(
      { error: sanitizeErrorForClient(error) },
      { status: 500 }
    );
  }
}
