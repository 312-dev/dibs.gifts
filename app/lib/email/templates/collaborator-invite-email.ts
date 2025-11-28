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

interface CollaboratorInviteEmailParams {
  to: string;
  inviterName: string;
  wishlistName: string;
  inviteUrl: string;
}

function generateCollaboratorInviteEmailHtml(params: CollaboratorInviteEmailParams): string {
  const { inviterName, wishlistName, inviteUrl } = params;
  const accentColor = emailColors.invite;

  const styles = getBaseEmailStyles(accentColor) + `
    .features-section {
      padding: 0 8px;
    }
    /* Dark mode overrides */
    @media (prefers-color-scheme: dark) {
      .wishlist-card {
        background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%) !important;
        border-color: ${accentColor}30 !important;
      }
      .wishlist-name {
        color: ${emailColors.headingDark} !important;
      }
      .invited-by {
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const features = [
    'Add, edit, and remove items from the wishlist',
    'Reorder items and rename the list',
    'Help keep the list up to date',
  ];

  const bodyContent = `
    <div class="container">
      ${getEmailHeroHeader('📝', "You're Invited to Collaborate!", `${inviterName} wants you to help manage their wishlist`)}

      <div class="email-body">
        ${getHighlightCard(wishlistName, `Shared by ${inviterName}`, accentColor)}

        <p style="text-align: center; color: ${emailColors.textLight}; font-size: 15px; margin-bottom: 24px;">
          As a collaborator, you'll have full editing access to this wishlist.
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

  return wrapEmailHtml(`You're invited to collaborate on ${wishlistName}`, styles, bodyContent);
}

function generateCollaboratorInviteEmailText(params: CollaboratorInviteEmailParams): string {
  const { inviterName, wishlistName, inviteUrl } = params;

  return `You're Invited to Collaborate on ${wishlistName}!

${inviterName} wants you to help manage their wishlist on dib.gifts.

As a collaborator, you can:
- Add, edit, and remove items from the wishlist
- Reorder items and rename the list
- Help keep the list up to date

Click here to accept the invitation:
${inviteUrl}

This invitation will expire in 30 days.

---
Sent with care from dib.gifts
Making gift-giving magical, one dib at a time`;
}

export async function sendCollaboratorInviteEmail(params: CollaboratorInviteEmailParams) {
  const subject = `📝 ${params.inviterName} invited you to collaborate on "${params.wishlistName}"`;
  const html = generateCollaboratorInviteEmailHtml(params);
  const text = generateCollaboratorInviteEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
