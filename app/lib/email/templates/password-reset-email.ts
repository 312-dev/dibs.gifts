import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
  getEmailIconSection,
  getActionButton,
} from '../branding';

interface PasswordResetParams {
  to: string;
  userName: string;
  resetUrl: string;
  expiresInHours: number;
}

function generatePasswordResetEmailHtml(params: PasswordResetParams): string {
  const { userName, resetUrl, expiresInHours } = params;
  const accentColor = emailColors.primary;

  const styles = getBaseEmailStyles(accentColor) + `
    .security-tips {
      background: linear-gradient(135deg, ${emailColors.background} 0%, ${emailColors.infoBg} 100%);
      border: 1px solid ${emailColors.border};
      border-radius: 12px;
      padding: 20px 24px;
      margin: 24px 0;
    }
    .security-tips-title {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      font-size: 14px;
      color: ${emailColors.heading};
      margin: 0 0 12px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .security-tips-list {
      margin: 0;
      padding-left: 20px;
      color: ${emailColors.textLight};
      font-size: 13px;
      line-height: 1.8;
    }
    @media (prefers-color-scheme: dark) {
      .security-tips {
        background: linear-gradient(135deg, ${emailColors.containerBgDark} 0%, ${emailColors.infoBgDark} 100%) !important;
        border-color: ${emailColors.borderDark} !important;
      }
      .security-tips-title {
        color: ${emailColors.headingDark} !important;
      }
      .security-tips-list {
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('🔐', 'Reset Your Password', userName)}

        <div class="message-box">
          <p class="message">
            We received a request to reset your password. Click the button below to create a new password for your account.
          </p>
        </div>

        ${getActionButton(resetUrl, 'Reset Password', accentColor)}

        <div class="expiry-wrapper">
          <span class="expiry-notice">This link expires in ${expiresInHours} hour${expiresInHours !== 1 ? 's' : ''}</span>
        </div>

        <div class="security-tips">
          <p class="security-tips-title">🛡️ Security Tips</p>
          <ul class="security-tips-list">
            <li>Use a strong, unique password</li>
            <li>Don't share your password with anyone</li>
            <li>Enable two-factor authentication if available</li>
          </ul>
        </div>

        <div class="warning-box">
          <strong>Didn't request this?</strong> You can safely ignore this email. Your password will not be changed until you click the reset button above.
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('Reset Your Password', styles, bodyContent);
}

function generatePasswordResetEmailText(params: PasswordResetParams): string {
  const { userName, resetUrl, expiresInHours } = params;

  return `Reset Your Password

Hi ${userName},

We received a request to reset your password. Click the link below to create a new password:
${resetUrl}

This link will expire in ${expiresInHours} hour${expiresInHours !== 1 ? 's' : ''}.

Security Tips:
- Use a strong, unique password
- Don't share your password with anyone
- Enable two-factor authentication if available

If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.

---
Sent with care from dib.gifts
Making gift-giving magical, one dib at a time`;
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
