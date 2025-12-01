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
  [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: '✅',
  [NotificationType.ITEM_PRICE_CHANGED]: '💵',
  [NotificationType.EVENT_STARTING]: '📅',
  [NotificationType.MAGIC_LINK]: '🔑',
  [NotificationType.SUPER_ADMIN_ASSIGNED]: '👑',
  [NotificationType.DIB_REVEALED]: '👀',
  [NotificationType.WISHLIST_INVITE]: '📝',
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: '✅',
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: '🤝',
  [NotificationType.ITEM_EDITED]: '✏️',
  [NotificationType.WISHLIST_REASSIGNED]: '🔄',
  // Anonymous public wishlist activity
  [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: '✨',
  [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: '👤',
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
  [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: emailColors.success,
  [NotificationType.ITEM_PRICE_CHANGED]: emailColors.warning,
  [NotificationType.EVENT_STARTING]: emailColors.primary,
  [NotificationType.MAGIC_LINK]: emailColors.primary,
  [NotificationType.SUPER_ADMIN_ASSIGNED]: emailColors.warning,
  [NotificationType.DIB_REVEALED]: emailColors.invite,
  [NotificationType.WISHLIST_INVITE]: emailColors.invite,
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: emailColors.success,
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: emailColors.success,
  [NotificationType.ITEM_EDITED]: emailColors.primary,
  [NotificationType.WISHLIST_REASSIGNED]: emailColors.primary,
  // Anonymous public wishlist activity
  [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: emailColors.success,
  [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: emailColors.primary,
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
  [NotificationType.ITEM_EDITED]: 'Item Updated',
};

/**
 * Format a message by bolding names and important terms.
 * Uses metadata to identify what should be bolded.
 */
function formatMessageHtml(message: string, metadata?: Record<string, unknown>): string {
  if (!metadata) return message;

  let formatted = message;

  // Bold actor/person names
  if (metadata.actorName && typeof metadata.actorName === 'string') {
    formatted = formatted.replace(
      new RegExp(`\\b${escapeRegex(metadata.actorName)}\\b`, 'g'),
      `<strong>${metadata.actorName}</strong>`
    );
  }

  // Bold group names (typically in quotes)
  if (metadata.groupName && typeof metadata.groupName === 'string') {
    formatted = formatted.replace(
      `"${metadata.groupName}"`,
      `"<strong>${metadata.groupName}</strong>"`
    );
  }

  // Bold wishlist names (typically in quotes)
  if (metadata.wishlistName && typeof metadata.wishlistName === 'string') {
    formatted = formatted.replace(
      `"${metadata.wishlistName}"`,
      `"<strong>${metadata.wishlistName}</strong>"`
    );
  }

  // Bold item names (typically in quotes)
  if (metadata.itemName && typeof metadata.itemName === 'string') {
    formatted = formatted.replace(
      `"${metadata.itemName}"`,
      `"<strong>${metadata.itemName}</strong>"`
    );
  }

  // Bold event names (typically in quotes)
  if (metadata.eventName && typeof metadata.eventName === 'string') {
    formatted = formatted.replace(
      `"${metadata.eventName}"`,
      `"<strong>${metadata.eventName}</strong>"`
    );
  }

  // Bold wishlist owner name (possessive form like "John's wishlist" or "James' wishlist")
  if (metadata.wishlistOwnerName && typeof metadata.wishlistOwnerName === 'string') {
    const ownerName = metadata.wishlistOwnerName;
    // Match possessive forms: "John's" or "James'" (name ending in s gets just apostrophe)
    const possessiveSuffix = ownerName.toLowerCase().endsWith('s') ? "'" : "'s";
    formatted = formatted.replace(
      `${ownerName}${possessiveSuffix}`,
      `<strong>${ownerName}</strong>${possessiveSuffix}`
    );
  }

  return formatted;
}

/**
 * Format a message for plain text by using asterisks for emphasis.
 */
function formatMessageText(message: string, metadata?: Record<string, unknown>): string {
  if (!metadata) return message;

  let formatted = message;

  // Emphasize actor/person names with asterisks
  if (metadata.actorName && typeof metadata.actorName === 'string') {
    formatted = formatted.replace(
      new RegExp(`\\b${escapeRegex(metadata.actorName)}\\b`, 'g'),
      `*${metadata.actorName}*`
    );
  }

  return formatted;
}

/**
 * Escape special regex characters in a string
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function generateNotificationEmailHtml(params: NotificationEmailParams): string {
  const { userName, type, title, message, actionUrl, metadata } = params;
  const icon = TYPE_ICONS[type];
  const accentColor = TYPE_COLORS[type];
  const baseUrl = getBaseUrl();
  const typeDescription = TYPE_DESCRIPTIONS[type];

  // Format message with bold names
  const formattedMessage = formatMessageHtml(message, metadata);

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
          <p class="message">${formattedMessage}</p>
        </div>

        ${actionButtonHtml}
      </div>

      ${getEmailFooter({ showManagePreferences: true, customMessage: `This notification was sent from <a href="${baseUrl}">Dibgifts</a>` })}
    </div>
  `;

  return wrapEmailHtml(title, styles, bodyContent);
}

function generateNotificationEmailText(params: NotificationEmailParams): string {
  const { userName, title, message, actionUrl, metadata } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';

  // Format message with asterisks for emphasis in plain text
  const formattedMessage = formatMessageText(message, metadata);

  let text = `${title}\n\nHi ${userName},\n\n${formattedMessage}`;

  if (actionUrl) {
    text += `\n\nView details: ${baseUrl}${actionUrl}`;
  }

  text += `\n\n---\nSent with care from Dibgifts\nManage your notification preferences: ${baseUrl}/account`;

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
