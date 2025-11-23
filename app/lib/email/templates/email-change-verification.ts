import { sendEmail } from '../smtp';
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
  const accentColor = emailColors.primary;

  const styles = getBaseEmailStyles(accentColor) + `
    .new-email {
      font-weight: 600;
      color: ${accentColor};
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('✉️', 'Verify Your New Email Address', userName)}

      <div class="message-box">
        <p class="message">
          You requested to change your email address to:<br>
          <span class="new-email">${newEmail}</span>
        </p>
      </div>

      ${getActionButton(verificationUrl, 'Verify Email Address', accentColor)}

      <p class="expiry-notice">
        This link will expire in ${expiresInHours} hours.
      </p>

      <div class="warning-box">
        If you didn't request this change, you can safely ignore this email. Your email address will not be changed.
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('Verify Your New Email Address', styles, bodyContent);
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
  const accentColor = emailColors.primary;
  const successColor = emailColors.success;

  const styles = getBaseEmailStyles(accentColor) + `
    .new-email {
      font-weight: 600;
      color: ${accentColor};
    }
    .success-box {
      background-color: ${emailColors.successBg};
      border-left: 4px solid ${successColor};
      padding: 16px;
      border-radius: 0 8px 8px 0;
      margin: 20px 0;
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('🔔', 'Email Address Changed', userName)}

      <div class="success-box">
        <p class="message">
          Your email address has been changed to:<br>
          <span class="new-email">${newEmail}</span>
        </p>
      </div>

      <div class="warning-box">
        If you didn't make this change, please contact us immediately at support@dib.gifts.
      </div>

      ${getEmailFooter({ customMessage: `This security notice was sent from <a href="${getBaseUrl()}">dib.gifts</a>` })}
    </div>
  `;

  return wrapEmailHtml('Email Address Changed', styles, bodyContent);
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
