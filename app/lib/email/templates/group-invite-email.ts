import { sendEmail } from '../smtp';

interface GroupInviteEmailParams {
  to: string;
  inviterName: string;
  groupName: string;
  inviteUrl: string;
}

function generateGroupInviteEmailHtml(params: GroupInviteEmailParams): string {
  const { inviterName, groupName, inviteUrl } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#8B5CF6'; // Purple for invites

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>You're invited to join ${groupName}</title>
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
          width: 64px;
          height: 64px;
          line-height: 64px;
          text-align: center;
          font-size: 32px;
          background-color: ${accentColor}15;
          border-radius: 50%;
          margin-bottom: 16px;
        }
        h1 {
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          font-weight: 600;
          font-size: 24px;
          color: #111;
          margin: 0 0 8px 0;
        }
        .subtitle {
          color: #666;
          font-size: 16px;
          margin-bottom: 24px;
        }
        .group-card {
          background-color: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 24px;
          margin: 24px 0;
          text-align: center;
        }
        .group-name {
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-size: 20px;
          font-weight: 600;
          color: #111;
          margin: 0 0 8px 0;
        }
        .invited-by {
          color: #666;
          font-size: 14px;
        }
        .action-container {
          text-align: center;
          margin: 32px 0;
        }
        .action-button {
          display: inline-block;
          padding: 14px 32px;
          background-color: ${accentColor};
          color: white;
          text-decoration: none;
          border-radius: 8px;
          font-weight: 600;
          font-size: 16px;
        }
        .link-fallback {
          margin-top: 16px;
          font-size: 13px;
          color: #666;
        }
        .link-fallback a {
          color: #4F46E5;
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
          border-top: 1px solid #e5e7eb;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        .footer a {
          color: #4F46E5;
          text-decoration: none;
        }
        .expire-note {
          margin-top: 16px;
          font-size: 12px;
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
    </body>
    </html>
  `;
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
