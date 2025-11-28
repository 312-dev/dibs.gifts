import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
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
    .new-email-card {
      background: linear-gradient(135deg, ${accentColor}08 0%, ${accentColor}15 100%);
      border: 1px solid ${accentColor}20;
      border-radius: 12px;
      padding: 20px 24px;
      margin: 24px 0;
      text-align: center;
    }
    .new-email-label {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: ${emailColors.textMuted};
      margin: 0 0 8px 0;
    }
    .new-email {
      font-family: ${emailFonts.heading};
      font-weight: 700;
      font-size: 18px;
      color: ${accentColor};
      margin: 0;
      word-break: break-all;
    }
    @media (prefers-color-scheme: dark) {
      .new-email-card {
        background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%) !important;
        border-color: ${accentColor}30 !important;
      }
      .new-email-label {
        color: ${emailColors.textMutedDark} !important;
      }
      .new-email {
        color: ${emailColors.primaryLight} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('✉️', 'Verify Your New Email', userName)}

        <p style="text-align: center; color: ${emailColors.textLight}; font-size: 15px; margin-bottom: 8px;">
          You requested to change your email address to:
        </p>

        <div class="new-email-card">
          <p class="new-email-label">New Email Address</p>
          <p class="new-email">${newEmail}</p>
        </div>

        <p style="text-align: center; color: ${emailColors.textLight}; font-size: 15px; margin-bottom: 24px;">
          Click the button below to verify this email address and complete the change.
        </p>

        ${getActionButton(verificationUrl, 'Verify Email Address', accentColor)}

        <div class="expiry-wrapper">
          <span class="expiry-notice">This link expires in ${expiresInHours} hours</span>
        </div>

        <div class="warning-box" style="margin-top: 24px;">
          <strong>Didn't request this?</strong> You can safely ignore this email. Your email address will not be changed until you click the verification button.
        </div>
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
Sent with care from dib.gifts
Making gift-giving magical, one dib at a time`;
}

function generateNotificationEmailHtml(params: EmailChangeNotificationParams): string {
  const { userName, newEmail } = params;
  const accentColor = emailColors.primary;
  const successColor = emailColors.success;

  const styles = getBaseEmailStyles(accentColor) + `
    .success-card {
      background: linear-gradient(135deg, ${emailColors.successBg} 0%, #D1FAE5 100%);
      border: 1px solid ${successColor}30;
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .success-icon {
      font-size: 36px;
      margin-bottom: 12px;
    }
    .success-title {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      font-size: 16px;
      color: ${emailColors.heading};
      margin: 0 0 12px 0;
    }
    .new-email {
      font-weight: 700;
      color: ${accentColor};
      font-size: 16px;
    }
    @media (prefers-color-scheme: dark) {
      .success-card {
        background: linear-gradient(135deg, ${emailColors.successBgDark} 0%, #052E16 100%) !important;
        border-color: ${successColor}40 !important;
      }
      .success-title {
        color: ${emailColors.headingDark} !important;
      }
      .new-email {
        color: ${emailColors.primaryLight} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('🔔', 'Email Address Changed', userName)}

        <div class="success-card">
          <div class="success-icon">✅</div>
          <p class="success-title">Your email has been successfully updated to:</p>
          <p class="new-email">${newEmail}</p>
        </div>

        <div class="warning-box">
          <strong>Didn't make this change?</strong> Please contact us immediately at <a href="mailto:support@dib.gifts" style="color: ${emailColors.warningText}; font-weight: 600;">support@dib.gifts</a> to secure your account.
        </div>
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

Your email address has been successfully changed to: ${newEmail}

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
