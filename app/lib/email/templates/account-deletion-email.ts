import { sendEmail } from '../smtp';
import {
  emailColors,
  emailSizing,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailIconSection,
  getActionButton,
} from '../branding';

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
  const baseUrl = getBaseUrl();
  const accentColor = emailColors.primary;
  const warningColor = emailColors.errorDark;

  const styles = getBaseEmailStyles(accentColor) + `
    .error-box {
      background-color: ${emailColors.errorBg};
      border-left: 4px solid ${warningColor};
      padding: 16px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 20px 0;
    }
    .deletion-date {
      font-weight: 600;
      color: ${warningColor};
    }
    .info-box {
      background-color: ${emailColors.infoBg};
      border-left: 4px solid ${accentColor};
      padding: 16px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 20px 0;
    }
    .info-title {
      font-weight: 600;
      color: ${emailColors.heading};
      margin: 0 0 8px 0;
    }
    .info-list {
      margin: 0;
      padding-left: 20px;
      color: ${emailColors.textLight};
    }
    .info-list li {
      margin-bottom: 4px;
    }
    .security-note {
      margin-top: 8px;
      color: ${emailColors.textMuted};
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('⚠', 'Account Deletion Scheduled', userName)}

      <div class="error-box">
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

      <p style="text-align: center; color: ${emailColors.textLight};">
        Changed your mind? You can cancel the deletion request at any time before the scheduled date.
      </p>

      ${getActionButton(recoveryUrl, 'Cancel Deletion', accentColor)}

      <div class="footer">
        <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
        <p class="security-note">
          If you did not request this deletion, please cancel it immediately and secure your account.
        </p>
      </div>
    </div>
  `;

  return wrapEmailHtml('Account Deletion Scheduled', styles, bodyContent);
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
  const baseUrl = getBaseUrl();
  const accentColor = emailColors.primary;
  const successColor = emailColors.success;

  const styles = getBaseEmailStyles(accentColor) + `
    .success-box {
      background-color: ${emailColors.successBg};
      border-left: 4px solid ${successColor};
      padding: 16px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 20px 0;
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('✓', 'Account Deletion Cancelled', userName)}

      <div class="success-box">
        <p class="message">
          Good news! Your account deletion request has been successfully cancelled. Your account and all your data remain safe and intact.
        </p>
      </div>

      <p style="text-align: center; color: ${emailColors.textLight};">
        Welcome back! Your wishlists, items, and all your information are exactly as you left them.
      </p>

      ${getActionButton(baseUrl, 'Go to dib.gifts', accentColor)}

      <div class="footer">
        <p>This email was sent from <a href="${baseUrl}">dib.gifts</a></p>
      </div>
    </div>
  `;

  return wrapEmailHtml('Account Deletion Cancelled', styles, bodyContent);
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
