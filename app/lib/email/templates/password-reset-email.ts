import { sendEmail } from '../smtp';

interface PasswordResetParams {
  to: string;
  userName: string;
  resetUrl: string;
  expiresInHours: number;
}

function generatePasswordResetEmailHtml(params: PasswordResetParams): string {
  const { userName, resetUrl, expiresInHours } = params;
  const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
  const accentColor = '#4F46E5';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your Password</title>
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
          <div class="icon-badge">🔐</div>
          <h1>Reset Your Password</h1>
          <p class="greeting">Hi ${userName},</p>
        </div>

        <div class="message-box">
          <p class="message">
            We received a request to reset your password. Click the button below to create a new password.
          </p>
        </div>

        <div class="action-container">
          <a href="${resetUrl}" class="action-button">
            Reset Password
          </a>
        </div>

        <p class="expiry-notice">
          This link will expire in ${expiresInHours} hour${expiresInHours !== 1 ? 's' : ''}.
        </p>

        <div class="warning-box">
          If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.
        </div>

        <div class="footer">
          <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function generatePasswordResetEmailText(params: PasswordResetParams): string {
  const { userName, resetUrl, expiresInHours } = params;

  return `Reset Your Password

Hi ${userName},

We received a request to reset your password. Click the link below to create a new password:
${resetUrl}

This link will expire in ${expiresInHours} hour${expiresInHours !== 1 ? 's' : ''}.

If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.

---
This email was sent from dib.gifts`;
}

export async function sendPasswordResetEmail(params: PasswordResetParams) {
  const html = generatePasswordResetEmailHtml(params);
  const text = generatePasswordResetEmailText(params);

  return sendEmail({
    to: params.to,
    subject: '🔐 Reset Your Password - dib.gifts',
    text,
    html,
  });
}
