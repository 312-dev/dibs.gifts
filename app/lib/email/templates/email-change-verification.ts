import { sendEmail } from '../smtp';

interface EmailChangeVerificationParams {
  to: string;
  userName: string;
  verificationUrl: string;
  newEmail: string;
  expiresInHours: number;
}

interface EmailChangeNotificationParams {
  to: string;
  userName: string;
  newEmail: string;
}

function generateVerificationEmailHtml(params: EmailChangeVerificationParams): string {
  const { userName, verificationUrl, newEmail, expiresInHours } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#4F46E5';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your New Email Address</title>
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
        .new-email {
          font-weight: 600;
          color: ${accentColor};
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
        .expiry-notice {
          text-align: center;
          font-size: 13px;
          color: #666;
          margin-top: 16px;
        }
        .warning-box {
          background-color: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
          font-size: 14px;
          color: #92400e;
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
          <div class="icon-badge">✉️</div>
          <h1>Verify Your New Email Address</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">
            You requested to change your email address to:<br>
            <span class="new-email">${newEmail}</span>
          </p>
        </div>

        <div class="action-container">
          <a href="${verificationUrl}" class="action-button">
            Verify Email Address
          </a>
        </div>

        <p class="expiry-notice">
          This link will expire in ${expiresInHours} hours.
        </p>

        <div class="warning-box">
          If you didn't request this change, you can safely ignore this email. Your email address will not be changed.
        </div>

        <div class="footer">
          <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateVerificationEmailText(params: EmailChangeVerificationParams): string {
  const { userName, verificationUrl, newEmail, expiresInHours } = params;

  return `Verify Your New Email Address

Hi ${userName},

You requested to change your email address to: ${newEmail}

Click the link below to verify this email address:
${verificationUrl}

This link will expire in ${expiresInHours} hours.

If you didn't request this change, you can safely ignore this email. Your email address will not be changed.

---
This email was sent from dib.gifts`;
}

function generateNotificationEmailHtml(params: EmailChangeNotificationParams): string {
  const { userName, newEmail } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#4F46E5';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Email Address Changed</title>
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
          background-color: #fef3c715;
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
          border-left: 4px solid #10b981;
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
        }
        .message {
          font-size: 16px;
          color: #333;
          margin: 0;
        }
        .new-email {
          font-weight: 600;
          color: ${accentColor};
        }
        .warning-box {
          background-color: #fef3c7;
          border-left: 4px solid #f59e0b;
          padding: 16px;
          border-radius: 0 8px 8px 0;
          margin: 20px 0;
          font-size: 14px;
          color: #92400e;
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
          <div class="icon-badge">🔔</div>
          <h1>Email Address Changed</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">
            Your email address has been changed to:<br>
            <span class="new-email">${newEmail}</span>
          </p>
        </div>

        <div class="warning-box">
          If you didn't make this change, please contact us immediately at support@dib.gifts.
        </div>

        <div class="footer">
          <p>This security notice was sent from <a href="${baseUrl}">dib.gifts</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generateNotificationEmailText(params: EmailChangeNotificationParams): string {
  const { userName, newEmail } = params;

  return `Email Address Changed

Hi ${userName},

Your email address has been changed to: ${newEmail}

If you didn't make this change, please contact us immediately at support@dib.gifts.

---
This security notice was sent from dib.gifts`;
}

export async function sendEmailChangeVerificationEmail(params: EmailChangeVerificationParams) {
  const html = generateVerificationEmailHtml(params);
  const text = generateVerificationEmailText(params);

  return sendEmail({
    to: params.to,
    subject: '✉️ Verify Your New Email Address - dib.gifts',
    text,
    html,
  });
}

export async function sendEmailChangeNotificationEmail(params: EmailChangeNotificationParams) {
  const html = generateNotificationEmailHtml(params);
  const text = generateNotificationEmailText(params);

  return sendEmail({
    to: params.to,
    subject: '🔔 Email Address Changed - dib.gifts',
    text,
    html,
  });
}
