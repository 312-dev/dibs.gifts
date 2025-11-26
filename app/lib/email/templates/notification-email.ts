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
  [NotificationType.GROUP_INVITE]: emailColors.invite, // Purple
  [NotificationType.NEW_MEMBER_JOINED]: emailColors.success, // Green
  [NotificationType.ITEM_CLAIMED]: '#3B82F6', // Blue
  [NotificationType.OFFLIST_IDEA_ADDED]: emailColors.warning, // Amber
  [NotificationType.ITEM_COMMENT]: '#6366F1', // Indigo
  [NotificationType.GROUP_DISBANDED]: emailColors.error, // Red
  [NotificationType.GROUP_DIB_FILLED]: emailColors.success, // Green
  [NotificationType.GROUP_DIB_JOINED]: emailColors.success, // Green
  [NotificationType.GROUP_DIB_LEFT]: emailColors.warning, // Amber
  [NotificationType.GROUP_DIB_PROMOTED]: emailColors.primary, // Primary
  [NotificationType.GROUP_DIB_PURCHASED]: emailColors.success, // Green
  [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: '#6366F1', // Indigo
  [NotificationType.GROUP_DIB_DEADLINE]: emailColors.warning, // Amber
  [NotificationType.ITEM_PRICE_CHANGED]: emailColors.warning, // Amber
  [NotificationType.EVENT_STARTING]: emailColors.primary, // Primary
  [NotificationType.MAGIC_LINK]: emailColors.primary, // Primary
  [NotificationType.SUPER_ADMIN_ASSIGNED]: emailColors.warning, // Amber
  [NotificationType.DIB_REVEALED]: emailColors.invite, // Purple
  [NotificationType.WISHLIST_INVITE]: emailColors.invite, // Purple
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: emailColors.success, // Green
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: emailColors.success, // Green
};

function generateNotificationEmailHtml(params: NotificationEmailParams): string {
  const { userName, type, title, message, actionUrl } = params;
  const icon = TYPE_ICONS[type];
  const accentColor = TYPE_COLORS[type];
  const baseUrl = getBaseUrl();

  const styles = getBaseEmailStyles(accentColor);

  const actionButtonHtml = actionUrl
    ? getActionButton(`${baseUrl}${actionUrl}`, 'View Details', accentColor)
    : '';

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection(icon, title, userName)}

      <div class="message-box">
        <p class="message">${message}</p>
      </div>

      ${actionButtonHtml}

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
