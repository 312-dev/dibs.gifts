import { sendEmail } from '../smtp';
import { NotificationType } from '../../../entities/notification/Notification.entity';
import {
  emailColors,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
  getEmailIconSection,
  getActionButton,
} from '../branding';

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
  [NotificationType.GROUP_DIB_LEFT]: '👋',
  [NotificationType.GROUP_DIB_PROMOTED]: '⭐',
  [NotificationType.GROUP_DIB_PURCHASED]: '🛒',
  [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: '💰',
  [NotificationType.GROUP_DIB_DEADLINE]: '⏰',
  [NotificationType.ITEM_PRICE_CHANGED]: '💵',
  [NotificationType.EVENT_STARTING]: '📅',
  [NotificationType.MAGIC_LINK]: '🔑',
  [NotificationType.SUPER_ADMIN_ASSIGNED]: '👑',
  [NotificationType.DIB_REVEALED]: '👀',
  [NotificationType.WISHLIST_INVITE]: '📝',
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: '✅',
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: '🤝',
};

// Map notification types to colors using branding constants
const TYPE_COLORS: Record<NotificationType, string> = {
  [NotificationType.GROUP_INVITE]: emailColors.invite,
  [NotificationType.NEW_MEMBER_JOINED]: emailColors.success,
  [NotificationType.ITEM_CLAIMED]: '#3B82F6',
  [NotificationType.OFFLIST_IDEA_ADDED]: emailColors.warning,
  [NotificationType.ITEM_COMMENT]: '#6366F1',
  [NotificationType.GROUP_DISBANDED]: emailColors.error,
  [NotificationType.GROUP_DIB_FILLED]: emailColors.success,
  [NotificationType.GROUP_DIB_JOINED]: emailColors.success,
  [NotificationType.GROUP_DIB_LEFT]: emailColors.warning,
  [NotificationType.GROUP_DIB_PROMOTED]: emailColors.primary,
  [NotificationType.GROUP_DIB_PURCHASED]: emailColors.success,
  [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: '#6366F1',
  [NotificationType.GROUP_DIB_DEADLINE]: emailColors.warning,
  [NotificationType.ITEM_PRICE_CHANGED]: emailColors.warning,
  [NotificationType.EVENT_STARTING]: emailColors.primary,
  [NotificationType.MAGIC_LINK]: emailColors.primary,
  [NotificationType.SUPER_ADMIN_ASSIGNED]: emailColors.warning,
  [NotificationType.DIB_REVEALED]: emailColors.invite,
  [NotificationType.WISHLIST_INVITE]: emailColors.invite,
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: emailColors.success,
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: emailColors.success,
};

// Friendly descriptions for notification types
const TYPE_DESCRIPTIONS: Partial<Record<NotificationType, string>> = {
  [NotificationType.GROUP_INVITE]: 'Group Invitation',
  [NotificationType.NEW_MEMBER_JOINED]: 'New Member',
  [NotificationType.ITEM_CLAIMED]: 'Item Dibbed',
  [NotificationType.GROUP_DIB_FILLED]: 'Group Dib Complete',
  [NotificationType.GROUP_DIB_JOINED]: 'Someone Joined Your Dib',
  [NotificationType.GROUP_DIB_PURCHASED]: 'Gift Purchased',
  [NotificationType.EVENT_STARTING]: 'Event Reminder',
};

function generateNotificationEmailHtml(params: NotificationEmailParams): string {
  const { userName, type, title, message, actionUrl } = params;
  const icon = TYPE_ICONS[type];
  const accentColor = TYPE_COLORS[type];
  const baseUrl = getBaseUrl();
  const typeDescription = TYPE_DESCRIPTIONS[type];

  const styles = getBaseEmailStyles(accentColor) + `
    .notification-type-badge {
      display: inline-block;
      background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%);
      color: ${accentColor};
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 4px 12px;
      border-radius: 20px;
      margin-bottom: 16px;
    }
    @media (prefers-color-scheme: dark) {
      .notification-type-badge {
        background: linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}30 100%) !important;
      }
    }
  `;

  const actionButtonHtml = actionUrl
    ? getActionButton(`${baseUrl}${actionUrl}`, 'View Details', accentColor)
    : '';

  const typeBadgeHtml = typeDescription
    ? `<div style="text-align: center;"><span class="notification-type-badge">${typeDescription}</span></div>`
    : '';

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${typeBadgeHtml}
        ${getEmailIconSection(icon, title, userName)}

        <div class="message-box">
          <p class="message">${message}</p>
        </div>

        ${actionButtonHtml}
      </div>

      ${getEmailFooter({ showManagePreferences: true, customMessage: `This notification was sent from <a href="${baseUrl}">dib.gifts</a>` })}
    </div>
  `;

  return wrapEmailHtml(title, styles, bodyContent);
}

function generateNotificationEmailText(params: NotificationEmailParams): string {
  const { userName, title, message, actionUrl } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';

  let text = `${title}\n\nHi ${userName},\n\n${message}`;

  if (actionUrl) {
    text += `\n\nView details: ${baseUrl}${actionUrl}`;
  }

  text += `\n\n---\nSent with care from dib.gifts\nManage your notification preferences: ${baseUrl}/account`;

  return text;
}

export async function sendNotificationEmail(params: NotificationEmailParams) {
  const subject = `${TYPE_ICONS[params.type]} ${params.title}`;
  const html = generateNotificationEmailHtml(params);
  const text = generateNotificationEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
