/**
 * Email Branding Constants
 *
 * Centralized branding configuration for all email templates.
 * This ensures consistent styling across all email communications.
 */

// =============================================================================
// BRAND COLORS
// =============================================================================

export const emailColors = {
  // Primary brand color - used for logo, main buttons, links
  primary: '#4F46E5',

  // Secondary colors for specific contexts
  invite: '#8B5CF6', // Purple - for invitations
  success: '#10B981', // Green - for positive actions
  warning: '#F59E0B', // Amber - for warnings
  error: '#EF4444', // Red - for errors/critical actions
  errorDark: '#DC2626', // Darker red - for deletion warnings

  // Neutral colors
  text: '#333333',
  textLight: '#666666',
  textMuted: '#999999',
  heading: '#111111',
  background: '#f9fafb',
  containerBg: '#ffffff',
  border: '#e5e7eb',

  // Contextual colors
  infoBg: '#f9fafb',
  warningBg: '#fef3c7',
  warningText: '#92400e',
  successBg: '#f0fdf4',
  errorBg: '#fef2f2',
} as const;

// =============================================================================
// TYPOGRAPHY
// =============================================================================

export const emailFonts = {
  body: "'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  heading:
    "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as const;

// =============================================================================
// SIZING
// =============================================================================

export const emailSizing = {
  maxWidth: '600px',
  containerPadding: '32px',
  iconBadgeSize: '48px',
  iconBadgeFontSize: '24px',
  buttonPadding: '12px 24px',
  buttonRadius: '6px',
  containerRadius: '12px',
  messageBoxRadius: '0 8px 8px 0',
} as const;

// =============================================================================
// BASE STYLES
// =============================================================================

/**
 * Generate the base CSS styles for email templates.
 * Uses the accent color for primary elements.
 */
export function getBaseEmailStyles(accentColor: string = emailColors.primary): string {
  return `
    body {
      font-family: ${emailFonts.body};
      line-height: 1.6;
      color: ${emailColors.text};
      max-width: ${emailSizing.maxWidth};
      margin: 0 auto;
      padding: 20px;
      background-color: ${emailColors.background};
    }
    .container {
      background-color: ${emailColors.containerBg};
      border-radius: ${emailSizing.containerRadius};
      padding: ${emailSizing.containerPadding};
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 24px;
    }
    .logo {
      font-family: ${emailFonts.heading};
      font-size: 24px;
      font-weight: 700;
      color: ${emailColors.primary};
      text-decoration: none;
    }
    .icon-badge {
      display: inline-block;
      width: ${emailSizing.iconBadgeSize};
      height: ${emailSizing.iconBadgeSize};
      line-height: ${emailSizing.iconBadgeSize};
      text-align: center;
      font-size: ${emailSizing.iconBadgeFontSize};
      background-color: ${accentColor}15;
      border-radius: 50%;
      margin-bottom: 16px;
    }
    h1 {
      font-family: ${emailFonts.heading};
      font-weight: 600;
      font-size: 22px;
      color: ${emailColors.heading};
      margin: 0 0 8px 0;
    }
    .greeting {
      color: ${emailColors.textLight};
      font-size: 14px;
      margin-bottom: 24px;
    }
    .message-box {
      background-color: ${emailColors.infoBg};
      border-left: 4px solid ${accentColor};
      padding: 16px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 20px 0;
    }
    .message {
      font-size: 16px;
      color: ${emailColors.text};
      margin: 0;
    }
    .action-container {
      text-align: center;
      margin: 24px 0;
    }
    .action-button {
      display: inline-block;
      padding: ${emailSizing.buttonPadding};
      background-color: ${accentColor};
      color: white;
      text-decoration: none;
      border-radius: ${emailSizing.buttonRadius};
      font-weight: 600;
    }
    .expiry-notice {
      text-align: center;
      font-size: 13px;
      color: ${emailColors.textLight};
      margin-top: 16px;
    }
    .warning-box {
      background-color: ${emailColors.warningBg};
      border-left: 4px solid ${emailColors.warning};
      padding: 16px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 20px 0;
      font-size: 14px;
      color: ${emailColors.warningText};
    }
    .link-fallback {
      margin-top: 16px;
      font-size: 13px;
      color: ${emailColors.textLight};
    }
    .link-fallback a {
      color: ${emailColors.primary};
      word-break: break-all;
    }
    .footer {
      margin-top: 32px;
      padding-top: 24px;
      border-top: 1px solid ${emailColors.border};
      text-align: center;
      font-size: 12px;
      color: ${emailColors.textLight};
    }
    .footer a {
      color: ${emailColors.primary};
      text-decoration: none;
    }
    .unsubscribe {
      margin-top: 16px;
      font-size: 11px;
      color: ${emailColors.textMuted};
    }
    .unsubscribe a {
      color: ${emailColors.textMuted};
    }
  `;
}

// =============================================================================
// TEMPLATE HELPERS
// =============================================================================

/**
 * Get the base URL for emails
 */
export function getBaseUrl(): string {
  return process.env.NEXTAUTH_URL || 'https://dib.gifts';
}

/**
 * Generate the email HTML wrapper with DOCTYPE, head, and body structure
 */
export function wrapEmailHtml(
  title: string,
  styles: string,
  bodyContent: string
): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      <style>
        ${styles}
      </style>
    </head>
    <body>
      ${bodyContent}
    </body>
    </html>
  `;
}

/**
 * Generate the standard email header with logo
 */
export function getEmailHeader(): string {
  const baseUrl = getBaseUrl();
  return `
    <div class="header">
      <a href="${baseUrl}" class="logo">dib.gifts</a>
    </div>
  `;
}

/**
 * Generate the standard email footer
 */
export function getEmailFooter(options?: {
  showManagePreferences?: boolean;
  customMessage?: string;
}): string {
  const baseUrl = getBaseUrl();
  const { showManagePreferences = false, customMessage } = options || {};

  let footer = `
    <div class="footer">
      <p>${customMessage || `This email was sent from <a href="${baseUrl}">dib.gifts</a>`}</p>
  `;

  if (showManagePreferences) {
    footer += `
      <p class="unsubscribe">
        <a href="${baseUrl}/account">Manage notification preferences</a>
      </p>
    `;
  }

  footer += '</div>';
  return footer;
}

/**
 * Generate the icon badge section with title and greeting
 */
export function getEmailIconSection(
  icon: string,
  title: string,
  userName: string
): string {
  return `
    <div style="text-align: center;">
      <div class="icon-badge">${icon}</div>
      <h1>${title}</h1>
      <p class="greeting">Hi ${userName},</p>
    </div>
  `;
}

/**
 * Generate a standard action button
 */
export function getActionButton(
  url: string,
  text: string,
  accentColor: string = emailColors.primary
): string {
  return `
    <div class="action-container">
      <a href="${url}" class="action-button" style="background-color: ${accentColor};">
        ${text}
      </a>
    </div>
  `;
}

/**
 * Generate an action button with link fallback
 */
export function getActionButtonWithFallback(
  url: string,
  buttonText: string,
  accentColor: string = emailColors.primary
): string {
  return `
    <div class="action-container">
      <a href="${url}" class="action-button" style="background-color: ${accentColor};">
        ${buttonText}
      </a>
      <p class="link-fallback">
        Or copy this link: <a href="${url}">${url}</a>
      </p>
    </div>
  `;
}
