import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
  emailSizing,
  getBaseUrl,
  wrapEmailHtml,
  getEmailHeader,
} from '../branding';

interface CollaboratorInviteEmailParams {
  to: string;
  inviterName: string;
  wishlistName: string;
  inviteUrl: string;
}

function generateCollaboratorInviteEmailHtml(params: CollaboratorInviteEmailParams): string {
  const { inviterName, wishlistName, inviteUrl } = params;
  const baseUrl = getBaseUrl();
  const accentColor = emailColors.invite; // Purple for invites

  const styles = `
    body {
      font-family: ${emailFonts.body};
      line-height: 1.6;
      color: ${emailColors.text};
      max-width: ${emailSizing.maxWidth};
      margin: 0 auto;
      padding: 20px;
      background-color: ${emailColors.background};
    }
    .container {
      background-color: ${emailColors.containerBg};
      border-radius: ${emailSizing.containerRadius};
      padding: ${emailSizing.containerPadding};
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo {
      font-family: ${emailFonts.heading};
      font-size: 24px;
      font-weight: 700;
      color: ${emailColors.primary};
      text-decoration: none;
    }
    .icon-badge {
      display: inline-block;
      width: ${emailSizing.iconBadgeSize};
      height: ${emailSizing.iconBadgeSize};
      line-height: ${emailSizing.iconBadgeSize};
      text-align: center;
      font-size: ${emailSizing.iconBadgeFontSize};
      background-color: ${accentColor}15;
      border-radius: 50%;
      margin-bottom: 16px;
    }
    h1 {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      font-size: 22px;
      color: ${emailColors.heading};
      margin: 0 0 8px 0;
    }
    .subtitle {
      color: ${emailColors.textLight};
      font-size: 16px;
      margin-bottom: 24px;
    }
    .wishlist-card {
      background-color: ${emailColors.infoBg};
      border: 1px solid ${emailColors.border};
      border-radius: ${emailSizing.containerRadius};
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .wishlist-name {
      font-family: ${emailFonts.heading};
      font-size: 20px;
      font-weight: 600;
      color: ${emailColors.heading};
      margin: 0 0 8px 0;
    }
    .invited-by {
      color: ${emailColors.textLight};
      font-size: 14px;
    }
    .action-container {
      text-align: center;
      margin: 32px 0;
    }
    .action-button {
      display: inline-block;
      padding: ${emailSizing.buttonPadding};
      background-color: ${accentColor};
      color: white;
      text-decoration: none;
      border-radius: ${emailSizing.buttonRadius};
      font-weight: 600;
    }
    .link-fallback {
      margin-top: 16px;
      font-size: 13px;
      color: ${emailColors.textLight};
    }
    .link-fallback a {
      color: ${accentColor};
      word-break: break-all;
    }
    .features {
      margin: 32px 0;
      padding: 0;
      list-style: none;
    }
    .features li {
      padding: 8px 0;
      padding-left: 24px;
      position: relative;
      color: #555;
    }
    .features li:before {
      content: "\u2713";
      position: absolute;
      left: 0;
      color: ${accentColor};
      font-weight: bold;
    }
    .footer {
      margin-top: 32px;
      padding-top: 24px;
      border-top: 1px solid ${emailColors.border};
      text-align: center;
      font-size: 12px;
      color: ${emailColors.textLight};
    }
    .footer a {
      color: ${emailColors.primary};
      text-decoration: none;
    }
    .expire-note {
      margin-top: 16px;
      font-size: 12px;
      color: ${emailColors.textMuted};
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div style="text-align: center;">
        <div class="icon-badge">&#128221;</div>
        <h1>You're Invited to Collaborate!</h1>
        <p class="subtitle">${inviterName} wants you to help manage their wishlist</p>
      </div>

      <div class="wishlist-card">
        <p class="wishlist-name">${wishlistName}</p>
        <p class="invited-by">Invited by ${inviterName}</p>
      </div>

      <ul class="features">
        <li>Add, edit, and remove items from the wishlist</li>
        <li>Reorder items and rename the list</li>
        <li>Help keep the list up to date</li>
      </ul>

      <div class="action-container">
        <a href="${inviteUrl}" class="action-button">Accept Invitation</a>
        <p class="link-fallback">
          Or copy this link: <a href="${inviteUrl}">${inviteUrl}</a>
        </p>
      </div>

      <div class="footer">
        <p>This invitation was sent from <a href="${baseUrl}">dib.gifts</a></p>
        <p class="expire-note">This invitation will expire in 30 days.</p>
      </div>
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
This invitation was sent from dib.gifts`;
}

export async function sendCollaboratorInviteEmail(params: CollaboratorInviteEmailParams) {
  const subject = `${params.inviterName} invited you to collaborate on "${params.wishlistName}" on dib.gifts`;
  const html = generateCollaboratorInviteEmailHtml(params);
  const text = generateCollaboratorInviteEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
