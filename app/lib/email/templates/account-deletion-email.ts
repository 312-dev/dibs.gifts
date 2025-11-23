import { sendEmail } from '../smtp';

interface AccountDeletionScheduledParams {
  to: string;
  userName: string;
  deletionDate: Date;
  recoveryUrl: string;
  gracePeriodDays: number;
}

interface AccountDeletionCancelledParams {
  to: string;
  userName: string;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function generateDeletionScheduledHtml(params: AccountDeletionScheduledParams): string {
  const { userName, deletionDate, recoveryUrl, gracePeriodDays } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#4F46E5';
  const warningColor = '#DC2626';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Account Deletion Scheduled</title>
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
          color: ${accentColor};
          text-decoration: none;
        }
        .icon-badge {
          display: inline-block;
          width: 48px;
          height: 48px;
          line-height: 48px;
          text-align: center;
          font-size: 24px;
          background-color: ${warningColor}15;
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
          background-color: #fef2f2;
          border-left: 4px solid ${warningColor};
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
        }
        .message {
          font-size: 16px;
          color: #333;
          margin: 0;
        }
        .deletion-date {
          font-weight: 600;
          color: ${warningColor};
        }
        .action-container {
          text-align: center;
          margin: 24px 0;
        }
        .action-button {
          display: inline-block;
          padding: 12px 24px;
          background-color: ${accentColor};
          color: white;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
        }
        .info-box {
          background-color: #f9fafb;
          border-left: 4px solid ${accentColor};
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
        }
        .info-title {
          font-weight: 600;
          color: #111;
          margin: 0 0 8px 0;
        }
        .info-list {
          margin: 0;
          padding-left: 20px;
          color: #666;
        }
        .info-list li {
          margin-bottom: 4px;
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
          color: ${accentColor};
          text-decoration: none;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <a href="${baseUrl}" class="logo">dib.gifts</a>
        </div>

        <div style="text-align: center;">
          <div class="icon-badge">&#9888;</div>
          <h1>Account Deletion Scheduled</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">
            Your account has been scheduled for permanent deletion on <span class="deletion-date">${formatDate(deletionDate)}</span>.
          </p>
        </div>

        <div class="info-box">
          <p class="info-title">What happens next:</p>
          <ul class="info-list">
            <li>You have <strong>${gracePeriodDays} days</strong> to cancel this request</li>
            <li>After this period, all your data will be permanently deleted</li>
            <li>This includes your wishlists, items, comments, and profile information</li>
            <li>This action cannot be undone after the grace period</li>
          </ul>
        </div>

        <p style="text-align: center; color: #666;">
          Changed your mind? You can cancel the deletion request at any time before the scheduled date.
        </p>

        <div class="action-container">
          <a href="${recoveryUrl}" class="action-button">
            Cancel Deletion
          </a>
        </div>

        <div class="footer">
          <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
          <p style="margin-top: 8px; color: #999;">
            If you did not request this deletion, please cancel it immediately and secure your account.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateDeletionScheduledText(params: AccountDeletionScheduledParams): string {
  const { userName, deletionDate, recoveryUrl, gracePeriodDays } = params;

  return `Account Deletion Scheduled

Hi ${userName},

Your account has been scheduled for permanent deletion on ${formatDate(deletionDate)}.

What happens next:
- You have ${gracePeriodDays} days to cancel this request
- After this period, all your data will be permanently deleted
- This includes your wishlists, items, comments, and profile information
- This action cannot be undone after the grace period

Changed your mind? Cancel the deletion here:
${recoveryUrl}

---
This email was sent from dib.gifts

If you did not request this deletion, please cancel it immediately and secure your account.`;
}

function generateDeletionCancelledHtml(params: AccountDeletionCancelledParams): string {
  const { userName } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#4F46E5';
  const successColor = '#16A34A';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Account Deletion Cancelled</title>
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
          color: ${accentColor};
          text-decoration: none;
        }
        .icon-badge {
          display: inline-block;
          width: 48px;
          height: 48px;
          line-height: 48px;
          text-align: center;
          font-size: 24px;
          background-color: ${successColor}15;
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
          background-color: #f0fdf4;
          border-left: 4px solid ${successColor};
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
        .action-button {
          display: inline-block;
          padding: 12px 24px;
          background-color: ${accentColor};
          color: white;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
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
          color: ${accentColor};
          text-decoration: none;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <a href="${baseUrl}" class="logo">dib.gifts</a>
        </div>

        <div style="text-align: center;">
          <div class="icon-badge">&#10003;</div>
          <h1>Account Deletion Cancelled</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">
            Good news! Your account deletion request has been successfully cancelled. Your account and all your data remain safe and intact.
          </p>
        </div>

        <p style="text-align: center; color: #666;">
          Welcome back! Your wishlists, items, and all your information are exactly as you left them.
        </p>

        <div class="action-container">
          <a href="${baseUrl}" class="action-button">
            Go to dib.gifts
          </a>
        </div>

        <div class="footer">
          <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateDeletionCancelledText(params: AccountDeletionCancelledParams): string {
  const { userName } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';

  return `Account Deletion Cancelled

Hi ${userName},

Good news! Your account deletion request has been successfully cancelled. Your account and all your data remain safe and intact.

Welcome back! Your wishlists, items, and all your information are exactly as you left them.

Visit dib.gifts: ${baseUrl}

---
This email was sent from dib.gifts`;
}

export async function sendAccountDeletionScheduledEmail(params: AccountDeletionScheduledParams) {
  const html = generateDeletionScheduledHtml(params);
  const text = generateDeletionScheduledText(params);

  return sendEmail({
    to: params.to,
    subject: 'Account Deletion Scheduled - dib.gifts',
    text,
    html,
  });
}

export async function sendAccountDeletionCancelledEmail(params: AccountDeletionCancelledParams) {
  const html = generateDeletionCancelledHtml(params);
  const text = generateDeletionCancelledText(params);

  return sendEmail({
    to: params.to,
    subject: 'Account Deletion Cancelled - dib.gifts',
    text,
    html,
  });
}
