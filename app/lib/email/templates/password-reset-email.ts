import { sendEmail } from '../smtp';
import {
  emailColors,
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

  const styles = getBaseEmailStyles(accentColor);

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('🔐', 'Reset Your Password', userName)}

      <div class="message-box">
        <p class="message">
          We received a request to reset your password. Click the button below to create a new password.
        </p>
      </div>

      ${getActionButton(resetUrl, 'Reset Password', accentColor)}

      <p class="expiry-notice">
        This link will expire in ${expiresInHours} hour${expiresInHours !== 1 ? 's' : ''}.
      </p>

      <div class="warning-box">
        If you didn't request a password reset, you can safely ignore this email. Your password will not be changed.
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
