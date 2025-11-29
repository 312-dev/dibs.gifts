import { sendEmail } from '../smtp';
import {
  emailColors,
  emailFonts,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
  getEmailIconSection,
} from '../branding';

interface TwoFaEmailParams {
  to: string;
  userName: string;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: Date;
}

function getSecurityDetails(params: TwoFaEmailParams): string {
  const timestamp = params.timestamp || new Date();
  const details: string[] = [
    `<strong>Time:</strong> ${timestamp.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC'
    })} UTC`,
  ];

  if (params.ipAddress && params.ipAddress !== 'unknown') {
    details.push(`<strong>IP Address:</strong> ${params.ipAddress}`);
  }

  return details.join('<br>');
}

// ============================================================
// 2FA Setup Complete Email
// ============================================================

function generate2FaSetupCompleteEmailHtml(params: TwoFaEmailParams): string {
  const { userName } = params;
  const accentColor = emailColors.success;

  const styles = getBaseEmailStyles(accentColor) + `
    .success-box {
      background: linear-gradient(135deg, ${emailColors.successBg} 0%, ${emailColors.background} 100%);
      border: 2px solid ${emailColors.success};
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .success-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .success-title {
      font-family: ${emailFonts.heading};
      font-size: 18px;
      font-weight: 700;
      color: ${emailColors.success};
      margin: 0 0 8px 0;
    }
    .success-text {
      font-family: ${emailFonts.body};
      font-size: 14px;
      color: ${emailColors.textLight};
      margin: 0;
    }
    .details-box {
      background: ${emailColors.background};
      border: 1px solid ${emailColors.border};
      border-radius: 8px;
      padding: 16px;
      margin: 16px 0;
      font-size: 13px;
      color: ${emailColors.textLight};
      line-height: 1.6;
    }
    @media (prefers-color-scheme: dark) {
      .success-box {
        background: linear-gradient(135deg, ${emailColors.successBgDark} 0%, ${emailColors.containerBgDark} 100%) !important;
      }
      .success-text {
        color: ${emailColors.textLightDark} !important;
      }
      .details-box {
        background: ${emailColors.containerBgDark} !important;
        border-color: ${emailColors.borderDark} !important;
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('🔐', '2FA Enabled', userName)}

        <div class="success-box">
          <div class="success-icon">✅</div>
          <p class="success-title">Two-Factor Authentication Enabled</p>
          <p class="success-text">Your admin account is now protected with 2FA</p>
        </div>

        <div class="message-box">
          <p class="message">
            Two-factor authentication has been successfully enabled on your admin account.
            You'll now need to enter a code from your authenticator app when accessing admin features.
          </p>
        </div>

        <div class="details-box">
          ${getSecurityDetails(params)}
        </div>

        <div class="warning-box">
          If you did not enable 2FA, please contact an administrator immediately as your account may be compromised.
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('2FA Enabled', styles, bodyContent);
}

export async function send2FaSetupCompleteEmail(params: TwoFaEmailParams): Promise<void> {
  const html = generate2FaSetupCompleteEmailHtml(params);

  const text = `Two-Factor Authentication Enabled

Hi ${params.userName},

Two-factor authentication has been successfully enabled on your admin account.
You'll now need to enter a code from your authenticator app when accessing admin features.

${params.timestamp ? `Time: ${params.timestamp.toLocaleString()}` : ''}
${params.ipAddress ? `IP Address: ${params.ipAddress}` : ''}

If you did not enable 2FA, please contact an administrator immediately as your account may be compromised.

---
This email was sent from dib.gifts
`;

  await sendEmail({
    to: params.to,
    subject: '🔐 Two-Factor Authentication Enabled',
    text,
    html,
  });
}

// ============================================================
// 2FA Reset Email
// ============================================================

function generate2FaResetEmailHtml(params: TwoFaEmailParams): string {
  const { userName } = params;
  const accentColor = emailColors.warning;

  const styles = getBaseEmailStyles(accentColor) + `
    .warning-banner {
      background: linear-gradient(135deg, ${emailColors.warningBg} 0%, ${emailColors.background} 100%);
      border: 2px solid ${emailColors.warning};
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .warning-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .warning-title {
      font-family: ${emailFonts.heading};
      font-size: 18px;
      font-weight: 700;
      color: ${emailColors.warning};
      margin: 0 0 8px 0;
    }
    .warning-text {
      font-family: ${emailFonts.body};
      font-size: 14px;
      color: ${emailColors.textLight};
      margin: 0;
    }
    .details-box {
      background: ${emailColors.background};
      border: 1px solid ${emailColors.border};
      border-radius: 8px;
      padding: 16px;
      margin: 16px 0;
      font-size: 13px;
      color: ${emailColors.textLight};
      line-height: 1.6;
    }
    @media (prefers-color-scheme: dark) {
      .warning-banner {
        background: linear-gradient(135deg, ${emailColors.warningBgDark} 0%, ${emailColors.containerBgDark} 100%) !important;
      }
      .warning-text {
        color: ${emailColors.textLightDark} !important;
      }
      .details-box {
        background: ${emailColors.containerBgDark} !important;
        border-color: ${emailColors.borderDark} !important;
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('⚠️', '2FA Reset', userName)}

        <div class="warning-banner">
          <div class="warning-icon">🔄</div>
          <p class="warning-title">Two-Factor Authentication Reset</p>
          <p class="warning-text">Your 2FA has been reset and reconfigured</p>
        </div>

        <div class="message-box">
          <p class="message">
            The two-factor authentication on your admin account has been reset and a new authenticator has been configured.
            Your previous authenticator app will no longer work.
          </p>
        </div>

        <div class="details-box">
          ${getSecurityDetails(params)}
        </div>

        <div class="warning-box">
          If you did not perform this action, please contact an administrator immediately and secure your account.
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('2FA Reset', styles, bodyContent);
}

export async function send2FaResetEmail(params: TwoFaEmailParams): Promise<void> {
  const html = generate2FaResetEmailHtml(params);

  const text = `Two-Factor Authentication Reset

Hi ${params.userName},

The two-factor authentication on your admin account has been reset and a new authenticator has been configured.
Your previous authenticator app will no longer work.

${params.timestamp ? `Time: ${params.timestamp.toLocaleString()}` : ''}
${params.ipAddress ? `IP Address: ${params.ipAddress}` : ''}

If you did not perform this action, please contact an administrator immediately and secure your account.

---
This email was sent from dib.gifts
`;

  await sendEmail({
    to: params.to,
    subject: '⚠️ Two-Factor Authentication Reset',
    text,
    html,
  });
}

// ============================================================
// Failed 2FA Attempts Email
// ============================================================

interface FailedAttemptsEmailParams extends TwoFaEmailParams {
  failedAttempts: number;
  lockedUntil?: Date;
}

function generateFailed2FaAttemptsEmailHtml(params: FailedAttemptsEmailParams): string {
  const { userName, failedAttempts, lockedUntil } = params;
  const accentColor = emailColors.error;

  const styles = getBaseEmailStyles(accentColor) + `
    .alert-box {
      background: linear-gradient(135deg, ${emailColors.errorBg} 0%, ${emailColors.background} 100%);
      border: 2px solid ${emailColors.error};
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .alert-icon {
      font-size: 48px;
      margin-bottom: 12px;
    }
    .alert-title {
      font-family: ${emailFonts.heading};
      font-size: 18px;
      font-weight: 700;
      color: ${emailColors.error};
      margin: 0 0 8px 0;
    }
    .alert-text {
      font-family: ${emailFonts.body};
      font-size: 14px;
      color: ${emailColors.textLight};
      margin: 0;
    }
    .attempt-count {
      font-family: ${emailFonts.heading};
      font-size: 32px;
      font-weight: 700;
      color: ${emailColors.error};
    }
    .details-box {
      background: ${emailColors.background};
      border: 1px solid ${emailColors.border};
      border-radius: 8px;
      padding: 16px;
      margin: 16px 0;
      font-size: 13px;
      color: ${emailColors.textLight};
      line-height: 1.6;
    }
    @media (prefers-color-scheme: dark) {
      .alert-box {
        background: linear-gradient(135deg, ${emailColors.errorBgDark} 0%, ${emailColors.containerBgDark} 100%) !important;
      }
      .alert-text {
        color: ${emailColors.textLightDark} !important;
      }
      .details-box {
        background: ${emailColors.containerBgDark} !important;
        border-color: ${emailColors.borderDark} !important;
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const lockoutMessage = lockedUntil
    ? `<p class="alert-text">Your account has been temporarily locked until ${lockedUntil.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'UTC'
      })} UTC</p>`
    : '';

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('🚨', 'Security Alert', userName)}

        <div class="alert-box">
          <div class="alert-icon">🔒</div>
          <p class="alert-title">Failed 2FA Verification Attempts</p>
          <p class="attempt-count">${failedAttempts} failed attempts</p>
          ${lockoutMessage}
        </div>

        <div class="message-box">
          <p class="message">
            There have been multiple failed attempts to verify the two-factor authentication code on your admin account.
            This could indicate someone is trying to access your account.
          </p>
        </div>

        <div class="details-box">
          ${getSecurityDetails(params)}
        </div>

        <div class="warning-box">
          If this wasn't you, please ensure your account credentials are secure and contact an administrator if you suspect unauthorized access.
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('Security Alert: Failed 2FA Attempts', styles, bodyContent);
}

export async function sendFailed2FaAttemptsEmail(params: FailedAttemptsEmailParams): Promise<void> {
  const html = generateFailed2FaAttemptsEmailHtml(params);

  const lockoutText = params.lockedUntil
    ? `Your account has been temporarily locked until ${params.lockedUntil.toLocaleString()}.`
    : '';

  const text = `Security Alert: Failed 2FA Verification Attempts

Hi ${params.userName},

There have been ${params.failedAttempts} failed attempts to verify the two-factor authentication code on your admin account.
This could indicate someone is trying to access your account.

${lockoutText}

${params.timestamp ? `Time: ${params.timestamp.toLocaleString()}` : ''}
${params.ipAddress ? `IP Address: ${params.ipAddress}` : ''}

If this wasn't you, please ensure your account credentials are secure and contact an administrator if you suspect unauthorized access.

---
This email was sent from dib.gifts
`;

  await sendEmail({
    to: params.to,
    subject: '🚨 Security Alert: Failed 2FA Verification Attempts',
    text,
    html,
  });
}
