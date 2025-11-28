import { sendEmail } from '../smtp';
import {
  emailColors,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeroHeader,
  getActionButtonWithFallback,
  getEmailFooter,
  getFeatureList,
  getHighlightCard,
} from '../branding';

interface GroupInviteEmailParams {
  to: string;
  inviterName: string;
  groupName: string;
  inviteUrl: string;
}

function generateGroupInviteEmailHtml(params: GroupInviteEmailParams): string {
  const { inviterName, groupName, inviteUrl } = params;
  const accentColor = emailColors.invite;

  const styles = getBaseEmailStyles(accentColor) + `
    .features-section {
      padding: 0 8px;
    }
    /* Dark mode overrides for invite-specific elements */
    @media (prefers-color-scheme: dark) {
      .group-card {
        background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%) !important;
        border-color: ${accentColor}30 !important;
      }
      .group-name {
        color: ${emailColors.headingDark} !important;
      }
      .invited-by {
        color: ${emailColors.textLightDark} !important;
      }
      .expire-note {
        color: ${emailColors.textMutedDark} !important;
      }
    }
  `;

  const features = [
    'Create and share wishlists with your group',
    'Coordinate gift-giving to avoid duplicates',
    'Keep track of what everyone wants',
  ];

  const bodyContent = `
    <div class="container">
      ${getEmailHeroHeader('👥', "You're Invited!", `${inviterName} wants you to join their gift group`)}

      <div class="email-body">
        ${getHighlightCard(groupName, `Invited by ${inviterName}`, accentColor)}

        <p style="text-align: center; color: ${emailColors.textLight}; font-size: 15px; margin-bottom: 24px;">
          Join this group to start coordinating gifts together!
        </p>

        <div class="features-section">
          <p style="font-weight: 600; color: ${emailColors.heading}; margin-bottom: 8px; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">What you can do:</p>
          ${getFeatureList(features, accentColor)}
        </div>

        ${getActionButtonWithFallback(inviteUrl, 'Accept Invitation', accentColor)}

        <div class="expiry-wrapper">
          <span class="expiry-notice">This invitation expires in 30 days</span>
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml(`You're invited to join ${groupName}`, styles, bodyContent);
}

function generateGroupInviteEmailText(params: GroupInviteEmailParams): string {
  const { inviterName, groupName, inviteUrl } = params;

  return `You're Invited to Join ${groupName}!

${inviterName} wants you to join their gift group on dib.gifts.

With dib.gifts, you can:
- Create and share wishlists with your group
- Coordinate gift-giving to avoid duplicates
- Keep track of what everyone wants

Click here to accept the invitation:
${inviteUrl}

This invitation will expire in 30 days.

---
Sent with care from dib.gifts
Making gift-giving magical, one dib at a time`;
}

export async function sendGroupInviteEmail(params: GroupInviteEmailParams) {
  const subject = `👥 ${params.inviterName} invited you to join ${params.groupName}`;
  const html = generateGroupInviteEmailHtml(params);
  const text = generateGroupInviteEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
