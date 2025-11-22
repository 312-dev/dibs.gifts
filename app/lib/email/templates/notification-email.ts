import { sendEmail } from '../smtp';
import { NotificationType } from '../../../entities/notification/Notification.entity';

interface NotificationEmailParams {
  to: string;
  userName: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

// Map notification types to icons (emoji for email compatibility)
const TYPE_ICONS: Record<NotificationType, string> = {
  [NotificationType.GROUP_INVITE]: '👥',
  [NotificationType.NEW_MEMBER_JOINED]: '🎉',
  [NotificationType.ITEM_CLAIMED]: '✓',
  [NotificationType.OFFLIST_IDEA_ADDED]: '💡',
  [NotificationType.ITEM_COMMENT]: '💬',
  [NotificationType.GROUP_DISBANDED]: '⚠️',
  [NotificationType.GROUP_DIB_FILLED]: '🎁',
  [NotificationType.GROUP_DIB_JOINED]: '🤝',
  [NotificationType.EVENT_STARTING]: '📅',
  [NotificationType.MAGIC_LINK]: '🔑',
  [NotificationType.SUPER_ADMIN_ASSIGNED]: '👑',
  [NotificationType.DIB_REVEALED]: '👀',
};

// Map notification types to colors
const TYPE_COLORS: Record<NotificationType, string> = {
  [NotificationType.GROUP_INVITE]: '#8B5CF6', // Purple
  [NotificationType.NEW_MEMBER_JOINED]: '#10B981', // Green
  [NotificationType.ITEM_CLAIMED]: '#3B82F6', // Blue
  [NotificationType.OFFLIST_IDEA_ADDED]: '#F59E0B', // Amber
  [NotificationType.ITEM_COMMENT]: '#6366F1', // Indigo
  [NotificationType.GROUP_DISBANDED]: '#EF4444', // Red
  [NotificationType.GROUP_DIB_FILLED]: '#10B981', // Green
  [NotificationType.GROUP_DIB_JOINED]: '#10B981', // Green
  [NotificationType.EVENT_STARTING]: '#4F46E5', // Primary
  [NotificationType.MAGIC_LINK]: '#4F46E5', // Primary
  [NotificationType.SUPER_ADMIN_ASSIGNED]: '#F59E0B', // Amber
  [NotificationType.DIB_REVEALED]: '#8B5CF6', // Purple
};

function generateNotificationEmailHtml(params: NotificationEmailParams): string {
  const { userName, type, title, message, actionUrl } = params;
  const icon = TYPE_ICONS[type];
  const accentColor = TYPE_COLORS[type];
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';

  const actionButton = actionUrl
    ? `
      <a href="${baseUrl}${actionUrl}"
         style="display: inline-block; padding: 12px 24px; background-color: ${accentColor}; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600;">
        View Details
      </a>
    `
    : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        body {
          font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f9fafb;
        }
        .container {
          background-color: white;
          border-radius: 12px;
          padding: 32px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          margin-bottom: 24px;
        }
        .logo {
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-size: 24px;
          font-weight: 700;
          color: #4F46E5;
          text-decoration: none;
        }
        .icon-badge {
          display: inline-block;
          width: 48px;
          height: 48px;
          line-height: 48px;
          text-align: center;
          font-size: 24px;
          background-color: ${accentColor}15;
          border-radius: 50%;
          margin-bottom: 16px;
        }
        h1 {
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          font-weight: 600;
          font-size: 22px;
          color: #111;
          margin: 0 0 8px 0;
        }
        .greeting {
          color: #666;
          font-size: 14px;
          margin-bottom: 24px;
        }
        .message-box {
          background-color: #f9fafb;
          border-left: 4px solid ${accentColor};
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
        }
        .message {
          font-size: 16px;
          color: #333;
          margin: 0;
        }
        .action-container {
          text-align: center;
          margin: 24px 0;
        }
        .footer {
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        .footer a {
          color: #4F46E5;
          text-decoration: none;
        }
        .unsubscribe {
          margin-top: 16px;
          font-size: 11px;
          color: #999;
        }
        .unsubscribe a {
          color: #999;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <a href="${baseUrl}" class="logo">dib.gifts</a>
        </div>

        <div style="text-align: center;">
          <div class="icon-badge">${icon}</div>
          <h1>${title}</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">${message}</p>
        </div>

        ${actionButton ? `<div class="action-container">${actionButton}</div>` : ''}

        <div class="footer">
          <p>This notification was sent from <a href="${baseUrl}">dib.gifts</a></p>
          <p class="unsubscribe">
            <a href="${baseUrl}/account">Manage notification preferences</a>
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateNotificationEmailText(params: NotificationEmailParams): string {
  const { userName, title, message, actionUrl } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';

  let text = `${title}\n\nHi ${userName},\n\n${message}`;

  if (actionUrl) {
    text += `\n\nView details: ${baseUrl}${actionUrl}`;
  }

  text += `\n\n---\nThis notification was sent from dib.gifts\nManage your notification preferences: ${baseUrl}/account`;

  return text;
}

export async function sendNotificationEmail(params: NotificationEmailParams) {
  const subject = `${TYPE_ICONS[params.type]} ${params.title} - dib.gifts`;
  const html = generateNotificationEmailHtml(params);
  const text = generateNotificationEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
