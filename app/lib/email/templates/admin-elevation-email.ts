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

interface AdminElevationParams {
  to: string;
  userName: string;
  code: string;
  expiresInMinutes: number;
}

function generateAdminElevationEmailHtml(params: AdminElevationParams): string {
  const { userName, code, expiresInMinutes } = params;
  const accentColor = emailColors.warning;

  const styles = getBaseEmailStyles(accentColor) + `
    .code-box {
      background: linear-gradient(135deg, ${emailColors.warningBg} 0%, ${emailColors.background} 100%);
      border: 2px solid ${emailColors.warning};
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
      text-align: center;
    }
    .code-label {
      font-family: ${emailFonts.body};
      font-size: 13px;
      color: ${emailColors.textLight};
      margin-bottom: 8px;
    }
    .code-value {
      font-family: ${emailFonts.heading};
      font-size: 32px;
      font-weight: 700;
      letter-spacing: 8px;
      color: ${emailColors.heading};
      margin: 0;
    }
    .security-notice {
      background: linear-gradient(135deg, ${emailColors.background} 0%, ${emailColors.errorBg} 100%);
      border: 1px solid ${emailColors.error};
      border-radius: 12px;
      padding: 16px 20px;
      margin: 24px 0;
    }
    .security-notice-title {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      font-size: 14px;
      color: ${emailColors.error};
      margin: 0 0 8px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .security-notice-text {
      font-family: ${emailFonts.body};
      font-size: 13px;
      color: ${emailColors.textLight};
      margin: 0;
      line-height: 1.5;
    }
    @media (prefers-color-scheme: dark) {
      .code-box {
        background: linear-gradient(135deg, ${emailColors.warningBgDark} 0%, ${emailColors.containerBgDark} 100%) !important;
        border-color: ${emailColors.warning} !important;
      }
      .code-label {
        color: ${emailColors.textLightDark} !important;
      }
      .code-value {
        color: ${emailColors.headingDark} !important;
      }
      .security-notice {
        background: linear-gradient(135deg, ${emailColors.containerBgDark} 0%, ${emailColors.errorBgDark} 100%) !important;
        border-color: ${emailColors.error} !important;
      }
      .security-notice-text {
        color: ${emailColors.textLightDark} !important;
      }
    }
  `;

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        ${getEmailIconSection('🔐', 'Admin Elevation Code', userName)}

        <div class="message-box">
          <p class="message">
            You're attempting to access elevated admin privileges. Use the verification code below to confirm your identity.
          </p>
        </div>

        <div class="code-box">
          <p class="code-label">Your verification code is:</p>
          <p class="code-value">${code}</p>
        </div>

        <div class="expiry-wrapper">
          <span class="expiry-notice">This code expires in ${expiresInMinutes} minute${expiresInMinutes !== 1 ? 's' : ''}</span>
        </div>

        <div class="security-notice">
          <p class="security-notice-title">
            <span>🛡️</span> Security Notice
          </p>
          <p class="security-notice-text">
            If you did not request this code, someone may have access to your account.
            Please secure your account immediately and contact support.
          </p>
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  return wrapEmailHtml('Admin Verification Code', styles, bodyContent);
}

export async function sendAdminElevationEmail(params: AdminElevationParams): Promise<void> {
  const html = generateAdminElevationEmailHtml(params);

  const text = `Admin Elevation Code

Hi ${params.userName},

You're attempting to access elevated admin privileges. Use the verification code below to confirm your identity.

Your verification code is: ${params.code}

This code expires in ${params.expiresInMinutes} minute${params.expiresInMinutes !== 1 ? 's' : ''}.

SECURITY NOTICE: If you did not request this code, someone may have access to your account. Please secure your account immediately and contact support.

---
This email was sent from dib.gifts
`;

  await sendEmail({
    to: params.to,
    subject: `🔐 Admin Verification Code: ${params.code}`,
    text,
    html,
  });
}
