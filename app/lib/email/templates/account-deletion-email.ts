import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
  emailSizing,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailIconSection,
  getActionButton,
  getEmailFooter,
  getFeatureList,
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
      background: linear-gradient(135deg, ${emailColors.errorBg} 0%, #FEE2E2 100%);
      border-left: 4px solid ${warningColor};
      padding: 20px 24px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 24px 0;
    }
    .error-box .message {
      color: ${emailColors.text};
      font-size: 15px;
      line-height: 1.6;
    }
    .deletion-date {
      font-weight: 700;
      color: ${warningColor};
      display: block;
      font-size: 16px;
      margin-top: 8px;
    }
    .info-card {
      background: linear-gradient(135deg, ${emailColors.background} 0%, ${emailColors.infoBg} 100%);
      border: 1px solid ${emailColors.border};
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
    }
    .info-title {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      color: ${emailColors.heading};
      margin: 0 0 16px 0;
      font-size: 15px;
    }
    .security-note {
      margin-top: 8px;
      padding: 12px 16px;
      background-color: ${emailColors.warningBg};
      border-radius: 8px;
      font-size: 13px;
      color: ${emailColors.warningText};
    }
    @media (prefers-color-scheme: dark) {
      .error-box {
        background: linear-gradient(135deg, ${emailColors.errorBgDark} 0%, #450A0A 100%) !important;
        border-left-color: ${emailColors.errorLight} !important;
      }
      .error-box .message {
        color: ${emailColors.textDark} !important;
      }
      .deletion-date {
        color: ${emailColors.errorLight} !important;
      }
      .info-card {
        background: linear-gradient(135deg, ${emailColors.containerBgDark} 0%, ${emailColors.infoBgDark} 100%) !important;
        border-color: ${emailColors.borderDark} !important;
      }
      .info-title {
        color: ${emailColors.headingDark} !important;
      }
      .security-note {
        background-color: ${emailColors.warningBgDark} !important;
        color: ${emailColors.warningTextDark} !important;
      }
    }
  `;

  const deletionItems = [
    `You have <strong>${gracePeriodDays} days</strong> to cancel this request`,
    'After this period, all your data will be permanently deleted',
    'This includes your wishlists, items, comments, and profile',
    'This action cannot be undone after the grace period',
  ];

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('⚠️', 'Account Deletion Scheduled', userName)}

        <div class="error-box">
          <p class="message">
            Your account has been scheduled for permanent deletion.
            <span class="deletion-date">${formatDate(deletionDate)}</span>
          </p>
        </div>

        <div class="info-card">
          <p class="info-title">What happens next:</p>
          ${getFeatureList(deletionItems, warningColor)}
        </div>

        <p style="text-align: center; color: ${emailColors.textLight}; font-size: 15px; margin: 24px 0;">
          Changed your mind? You can cancel the deletion request at any time before the scheduled date.
        </p>

        ${getActionButton(recoveryUrl, 'Cancel Deletion', accentColor)}

        <div class="security-note" style="margin-top: 24px;">
          <strong>Security notice:</strong> If you didn't request this deletion, please cancel it immediately and secure your account.
        </div>
      </div>

      ${getEmailFooter()}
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
Sent with care from dib.gifts

SECURITY NOTICE: If you didn't request this deletion, please cancel it immediately and secure your account.`;
}

function generateDeletionCancelledHtml(params: AccountDeletionCancelledParams): string {
  const { userName } = params;
  const baseUrl = getBaseUrl();
  const accentColor = emailColors.primary;
  const successColor = emailColors.success;

  const styles = getBaseEmailStyles(accentColor) + `
    .success-box {
      background: linear-gradient(135deg, ${emailColors.successBg} 0%, #D1FAE5 100%);
      border-left: 4px solid ${successColor};
      padding: 20px 24px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 24px 0;
    }
    .success-box .message {
      color: ${emailColors.text};
      font-size: 15px;
      line-height: 1.6;
    }
    .welcome-back {
      text-align: center;
      padding: 24px;
      background: linear-gradient(135deg, ${successColor}08 0%, ${successColor}15 100%);
      border-radius: 12px;
      margin: 24px 0;
    }
    .welcome-back-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .welcome-back-text {
      color: ${emailColors.heading};
      font-family: ${emailFonts.heading};
      font-size: 18px;
      font-weight: 600;
      margin: 0;
    }
    @media (prefers-color-scheme: dark) {
      .success-box {
        background: linear-gradient(135deg, ${emailColors.successBgDark} 0%, #052E16 100%) !important;
        border-left-color: ${emailColors.successLight} !important;
      }
      .success-box .message {
        color: ${emailColors.textDark} !important;
      }
      .welcome-back {
        background: linear-gradient(135deg, ${successColor}15 0%, ${successColor}25 100%) !important;
      }
      .welcome-back-text {
        color: ${emailColors.headingDark} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('✅', 'Account Deletion Cancelled', userName)}

        <div class="success-box">
          <p class="message">
            Good news! Your account deletion request has been successfully cancelled. Your account and all your data remain safe and intact.
          </p>
        </div>

        <div class="welcome-back">
          <div class="welcome-back-icon">🎉</div>
          <p class="welcome-back-text">Welcome back! Your wishlists are waiting for you.</p>
        </div>

        ${getActionButton(baseUrl, 'Go to dib.gifts', accentColor)}
      </div>

      ${getEmailFooter()}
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
Sent with care from dib.gifts
Making gift-giving magical, one dib at a time`;
}

export async function sendAccountDeletionScheduledEmail(params: AccountDeletionScheduledParams) {
  const html = generateDeletionScheduledHtml(params);
  const text = generateDeletionScheduledText(params);

  return sendEmail({
    to: params.to,
    subject: '⚠️ Account Deletion Scheduled - dib.gifts',
    text,
    html,
  });
}

export async function sendAccountDeletionCancelledEmail(params: AccountDeletionCancelledParams) {
  const html = generateDeletionCancelledHtml(params);
  const text = generateDeletionCancelledText(params);

  return sendEmail({
    to: params.to,
    subject: '✅ Account Deletion Cancelled - dib.gifts',
    text,
    html,
  });
}
