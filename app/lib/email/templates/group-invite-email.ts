import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
  emailSizing,
  getBaseUrl,
  wrapEmailHtml,
  getEmailHeader,
} from '../branding';

interface GroupInviteEmailParams {
  to: string;
  inviterName: string;
  groupName: string;
  inviteUrl: string;
}

function generateGroupInviteEmailHtml(params: GroupInviteEmailParams): string {
  const { inviterName, groupName, inviteUrl } = params;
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
    .group-card {
      background-color: ${emailColors.infoBg};
      border: 1px solid ${emailColors.border};
      border-radius: ${emailSizing.containerRadius};
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .group-name {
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
      content: "✓";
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
        <div class="icon-badge">👥</div>
        <h1>You're Invited!</h1>
        <p class="subtitle">${inviterName} wants you to join their gift group</p>
      </div>

      <div class="group-card">
        <p class="group-name">${groupName}</p>
        <p class="invited-by">Invited by ${inviterName}</p>
      </div>

      <ul class="features">
        <li>Create and share wishlists with your group</li>
        <li>Coordinate gift-giving to avoid duplicates</li>
        <li>Keep track of what everyone wants</li>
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
This invitation was sent from dib.gifts`;
}

export async function sendGroupInviteEmail(params: GroupInviteEmailParams) {
  const subject = `👥 ${params.inviterName} invited you to join ${params.groupName} on dib.gifts`;
  const html = generateGroupInviteEmailHtml(params);
  const text = generateGroupInviteEmailText(params);

  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
  });
}
