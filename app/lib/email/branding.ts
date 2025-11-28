/**
 * Email Branding Constants
 *
 * Centralized branding configuration for all email templates.
 * This ensures consistent styling across all email communications.
 *
 * Dark mode support: Uses @media (prefers-color-scheme: dark) for email clients
 * that support it, with inline styles as fallbacks for maximum compatibility.
 */

// =============================================================================
// BRAND COLORS
// =============================================================================

export const emailColors = {
  // Primary brand color - used for logo, main buttons, links
  primary: '#4F46E5',
  primaryLight: '#6366F1', // Lighter for dark mode
  primaryDark: '#3730A3', // Darker variant

  // Secondary colors for specific contexts
  invite: '#8B5CF6', // Purple - for invitations
  inviteLight: '#A78BFA', // Lighter for dark mode
  success: '#10B981', // Green - for positive actions
  successLight: '#34D399', // Lighter for dark mode
  warning: '#F59E0B', // Amber - for warnings
  warningLight: '#FBBF24', // Lighter for dark mode
  error: '#EF4444', // Red - for errors/critical actions
  errorLight: '#F87171', // Lighter for dark mode
  errorDark: '#DC2626', // Darker red - for deletion warnings

  // Light mode neutral colors
  text: '#374151',
  textLight: '#6B7280',
  textMuted: '#9CA3AF',
  heading: '#111827',
  background: '#f3f4f6',
  containerBg: '#ffffff',
  border: '#e5e7eb',

  // Dark mode neutral colors
  textDark: '#E5E7EB',
  textLightDark: '#9CA3AF',
  textMutedDark: '#6B7280',
  headingDark: '#F9FAFB',
  backgroundDark: '#111827',
  containerBgDark: '#1F2937',
  borderDark: '#374151',

  // Contextual colors (light mode)
  infoBg: '#EEF2FF',
  warningBg: '#FEF3C7',
  warningText: '#92400E',
  successBg: '#ECFDF5',
  errorBg: '#FEF2F2',

  // Contextual colors (dark mode)
  infoBgDark: '#1E1B4B',
  warningBgDark: '#78350F',
  warningTextDark: '#FDE68A',
  successBgDark: '#064E3B',
  errorBgDark: '#7F1D1D',

  // Additional colors for visual enhancement
  gradientStart: '#4F46E5',
  gradientEnd: '#7C3AED',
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
  containerPadding: '40px',
  iconBadgeSize: '56px',
  iconBadgeFontSize: '28px',
  buttonPadding: '14px 32px',
  buttonRadius: '8px',
  containerRadius: '16px',
  messageBoxRadius: '0 12px 12px 0',
  headerHeight: '80px',
} as const;

// =============================================================================
// BASE STYLES
// =============================================================================

/**
 * Generate the base CSS styles for email templates.
 * Uses the accent color for primary elements.
 * Includes dark mode support via @media (prefers-color-scheme: dark)
 */
export function getBaseEmailStyles(accentColor: string = emailColors.primary): string {
  return `
    * {
      box-sizing: border-box;
    }
    body {
      font-family: ${emailFonts.body};
      line-height: 1.7;
      color: ${emailColors.text};
      max-width: ${emailSizing.maxWidth};
      margin: 0 auto;
      padding: 24px 16px;
      background-color: ${emailColors.background};
      -webkit-font-smoothing: antialiased;
    }
    .container {
      background-color: ${emailColors.containerBg};
      border-radius: ${emailSizing.containerRadius};
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      overflow: hidden;
    }
    .email-header {
      background: linear-gradient(135deg, ${emailColors.gradientStart} 0%, ${emailColors.gradientEnd} 100%);
      padding: 32px ${emailSizing.containerPadding};
      text-align: center;
    }
    .email-header-simple {
      padding: 24px ${emailSizing.containerPadding} 16px;
      text-align: center;
      border-bottom: 1px solid ${emailColors.border};
    }
    .email-body {
      padding: ${emailSizing.containerPadding};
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
    .logo-white {
      filter: brightness(0) invert(1);
    }
    .icon-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: ${emailSizing.iconBadgeSize};
      height: ${emailSizing.iconBadgeSize};
      font-size: ${emailSizing.iconBadgeFontSize};
      background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%);
      border: 2px solid ${accentColor}30;
      border-radius: 50%;
      margin-bottom: 20px;
    }
    h1 {
      font-family: ${emailFonts.heading};
      font-weight: 700;
      font-size: 26px;
      color: ${emailColors.heading};
      margin: 0 0 12px 0;
      letter-spacing: -0.02em;
    }
    h1.white {
      color: #ffffff;
    }
    .greeting {
      color: ${emailColors.textLight};
      font-size: 15px;
      margin-bottom: 28px;
    }
    .greeting.white {
      color: rgba(255, 255, 255, 0.9);
    }
    .message-box {
      background: linear-gradient(135deg, ${emailColors.infoBg} 0%, ${accentColor}08 100%);
      border-left: 4px solid ${accentColor};
      padding: 20px 24px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 24px 0;
    }
    .message {
      font-size: 16px;
      color: ${emailColors.text};
      margin: 0;
      line-height: 1.6;
    }
    .action-container {
      text-align: center;
      margin: 32px 0;
    }
    .action-button {
      display: inline-block;
      padding: ${emailSizing.buttonPadding};
      background: linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%);
      color: #ffffff !important;
      text-decoration: none;
      border-radius: ${emailSizing.buttonRadius};
      font-weight: 700;
      font-size: 15px;
      border: none;
      box-shadow: 0 4px 14px 0 ${accentColor}40;
      transition: all 0.2s ease;
    }
    .expiry-notice {
      text-align: center;
      font-size: 13px;
      color: ${emailColors.textMuted};
      margin-top: 16px;
      padding: 8px 16px;
      background-color: ${emailColors.background};
      border-radius: 20px;
      display: inline-block;
    }
    .expiry-wrapper {
      text-align: center;
      margin-top: 8px;
    }
    .warning-box {
      background: linear-gradient(135deg, ${emailColors.warningBg} 0%, #FEF9C3 100%);
      border-left: 4px solid ${emailColors.warning};
      padding: 16px 20px;
      border-radius: ${emailSizing.messageBoxRadius};
      margin: 24px 0;
      font-size: 14px;
      color: ${emailColors.warningText};
    }
    .link-fallback {
      margin-top: 20px;
      font-size: 12px;
      color: ${emailColors.textMuted};
      text-align: center;
    }
    .link-fallback a {
      color: ${accentColor};
      word-break: break-all;
    }
    .divider {
      height: 1px;
      background: linear-gradient(90deg, transparent 0%, ${emailColors.border} 50%, transparent 100%);
      margin: 32px 0;
    }
    .footer {
      margin-top: 0;
      padding: 24px ${emailSizing.containerPadding};
      background-color: ${emailColors.background};
      text-align: center;
      font-size: 13px;
      color: ${emailColors.textLight};
    }
    .footer a {
      color: ${emailColors.primary};
      text-decoration: none;
      font-weight: 500;
    }
    .footer-logo {
      margin-bottom: 16px;
    }
    .unsubscribe {
      margin-top: 16px;
      font-size: 12px;
      color: ${emailColors.textMuted};
    }
    .unsubscribe a {
      color: ${emailColors.textMuted};
      text-decoration: underline;
    }
    .social-links {
      margin: 16px 0;
    }
    .social-links a {
      display: inline-block;
      margin: 0 8px;
      color: ${emailColors.textMuted};
    }
    /* Dark mode support for email clients */
    @media (prefers-color-scheme: dark) {
      body {
        background-color: ${emailColors.backgroundDark} !important;
        color: ${emailColors.textDark} !important;
      }
      .container {
        background-color: ${emailColors.containerBgDark} !important;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2) !important;
      }
      .email-header-simple {
        border-bottom-color: ${emailColors.borderDark} !important;
      }
      .logo {
        color: ${emailColors.primaryLight} !important;
      }
      .icon-badge {
        background: linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}30 100%) !important;
        border-color: ${accentColor}40 !important;
      }
      h1 {
        color: ${emailColors.headingDark} !important;
      }
      .greeting {
        color: ${emailColors.textLightDark} !important;
      }
      .message-box {
        background: linear-gradient(135deg, ${emailColors.infoBgDark} 0%, ${accentColor}15 100%) !important;
      }
      .message {
        color: ${emailColors.textDark} !important;
      }
      .expiry-notice {
        color: ${emailColors.textMutedDark} !important;
        background-color: ${emailColors.backgroundDark} !important;
      }
      .warning-box {
        background: linear-gradient(135deg, ${emailColors.warningBgDark} 0%, #713F12 100%) !important;
        color: ${emailColors.warningTextDark} !important;
      }
      .link-fallback {
        color: ${emailColors.textMutedDark} !important;
      }
      .link-fallback a {
        color: ${emailColors.primaryLight} !important;
      }
      .divider {
        background: linear-gradient(90deg, transparent 0%, ${emailColors.borderDark} 50%, transparent 100%) !important;
      }
      .footer {
        background-color: ${emailColors.backgroundDark} !important;
        color: ${emailColors.textLightDark} !important;
      }
      .footer a {
        color: ${emailColors.primaryLight} !important;
      }
      .unsubscribe {
        color: ${emailColors.textMutedDark} !important;
      }
      .unsubscribe a {
        color: ${emailColors.textMutedDark} !important;
      }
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
 * Generate the email HTML wrapper with DOCTYPE, head, and body structure.
 * Includes dark mode support via color-scheme meta tag and CSS.
 */
export function wrapEmailHtml(
  title: string,
  styles: string,
  bodyContent: string
): string {
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta http-equiv="X-UA-Compatible" content="IE=edge">
      <meta name="color-scheme" content="light dark">
      <meta name="supported-color-schemes" content="light dark">
      <meta name="x-apple-disable-message-reformatting">
      <title>${title}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700&family=Poppins:wght@600;700&display=swap" rel="stylesheet">
      <style>
        :root {
          color-scheme: light dark;
          supported-color-schemes: light dark;
        }
        ${styles}
      </style>
      <!--[if mso]>
      <style type="text/css">
        body, table, td {
          font-family: Arial, sans-serif !important;
        }
        .action-button {
          background-color: ${emailColors.primary} !important;
          color: #ffffff !important;
          padding: 14px 32px !important;
        }
      </style>
      <![endif]-->
    </head>
    <body>
      ${bodyContent}
    </body>
    </html>
  `;
}

/**
 * Generate the standard email header with plain text branding
 */
export function getEmailHeader(options?: { variant?: 'simple' | 'branded' }): string {
  const baseUrl = getBaseUrl();
  const variant = options?.variant || 'simple';

  if (variant === 'branded') {
    return `
      <div class="email-header">
        <a href="${baseUrl}" class="logo" style="color: #ffffff !important; text-decoration: none; font-family: ${emailFonts.heading}; font-size: 24px; font-weight: 700;">dib.gifts</a>
      </div>
    `;
  }

  return `
    <div class="email-header-simple">
      <a href="${baseUrl}" class="logo" style="text-decoration: none; font-family: ${emailFonts.heading}; font-size: 24px; font-weight: 700; color: ${emailColors.primary};">dib.gifts</a>
    </div>
  `;
}

/**
 * Generate the standard email footer with plain text branding
 */
export function getEmailFooter(options?: {
  showManagePreferences?: boolean;
  customMessage?: string;
}): string {
  const baseUrl = getBaseUrl();
  const { showManagePreferences = false, customMessage } = options || {};

  let footer = `
    <div class="footer">
      <div class="footer-logo" style="margin-bottom: 16px;">
        <a href="${baseUrl}" style="text-decoration: none; font-family: ${emailFonts.heading}; font-size: 18px; font-weight: 700; color: ${emailColors.textLight};">dib.gifts</a>
      </div>
      <p style="margin: 0 0 8px 0;">${customMessage || `Sent with care from <a href="${baseUrl}">dib.gifts</a>`}</p>
      <p style="margin: 0; color: ${emailColors.textMuted};">Making gift-giving magical, one dib at a time</p>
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
    <div style="text-align: center; margin-bottom: 8px;">
      <div class="icon-badge">${icon}</div>
      <h1>${title}</h1>
      <p class="greeting">Hi ${userName},</p>
    </div>
  `;
}

/**
 * Generate a branded header section with icon and title on gradient background
 */
export function getEmailHeroHeader(
  icon: string,
  title: string,
  subtitle?: string
): string {
  const baseUrl = getBaseUrl();
  return `
    <div class="email-header">
      <a href="${baseUrl}" style="text-decoration: none; display: block; margin-bottom: 20px; font-family: ${emailFonts.heading}; font-size: 24px; font-weight: 700; color: #ffffff !important;">dib.gifts</a>
      <div style="font-size: 40px; margin-bottom: 16px;">${icon}</div>
      <h1 class="white" style="color: #ffffff !important;">${title}</h1>
      ${subtitle ? `<p class="greeting white" style="color: rgba(255,255,255,0.9) !important; margin-bottom: 0;">${subtitle}</p>` : ''}
    </div>
  `;
}

/**
 * Generate a standard action button with robust dark mode support.
 * Uses inline styles to ensure button text stays white in all email clients.
 */
export function getActionButton(
  url: string,
  text: string,
  accentColor: string = emailColors.primary
): string {
  return `
    <div class="action-container">
      <a href="${url}" class="action-button" style="display: inline-block; padding: ${emailSizing.buttonPadding}; background: linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%); color: #ffffff !important; text-decoration: none; border-radius: ${emailSizing.buttonRadius}; font-weight: 700; font-size: 15px; border: none; box-shadow: 0 4px 14px 0 ${accentColor}40; mso-padding-alt: 0; text-underline-color: ${accentColor};">
        <!--[if mso]><i style="mso-font-width:200%;mso-text-raise:100%" hidden>&nbsp;</i><![endif]-->
        <span style="mso-text-raise:50%; color: #ffffff !important;">${text}</span>
        <!--[if mso]><i style="mso-font-width:200%;" hidden>&nbsp;</i><![endif]-->
      </a>
    </div>
  `;
}

/**
 * Generate an action button with link fallback for robust dark mode support.
 */
export function getActionButtonWithFallback(
  url: string,
  buttonText: string,
  accentColor: string = emailColors.primary
): string {
  return `
    <div class="action-container">
      <a href="${url}" class="action-button" style="display: inline-block; padding: ${emailSizing.buttonPadding}; background: linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%); color: #ffffff !important; text-decoration: none; border-radius: ${emailSizing.buttonRadius}; font-weight: 700; font-size: 15px; border: none; box-shadow: 0 4px 14px 0 ${accentColor}40; mso-padding-alt: 0; text-underline-color: ${accentColor};">
        <!--[if mso]><i style="mso-font-width:200%;mso-text-raise:100%" hidden>&nbsp;</i><![endif]-->
        <span style="mso-text-raise:50%; color: #ffffff !important;">${buttonText}</span>
        <!--[if mso]><i style="mso-font-width:200%;" hidden>&nbsp;</i><![endif]-->
      </a>
      <p class="link-fallback">
        Or copy this link: <a href="${url}">${url}</a>
      </p>
    </div>
  `;
}

/**
 * Generate a feature list with checkmarks
 */
export function getFeatureList(features: string[], accentColor: string = emailColors.primary): string {
  const items = features
    .map(
      (feature) => `
      <tr>
        <td style="padding: 10px 0; vertical-align: top; width: 28px;">
          <div style="width: 20px; height: 20px; background: linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}25 100%); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;">
            <span style="color: ${accentColor}; font-size: 12px; font-weight: bold;">&#10003;</span>
          </div>
        </td>
        <td style="padding: 10px 0 10px 12px; color: ${emailColors.text}; font-size: 15px; line-height: 1.5;">
          ${feature}
        </td>
      </tr>
    `
    )
    .join('');

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%; margin: 24px 0;">
      ${items}
    </table>
  `;
}

/**
 * Generate a highlighted card section
 */
export function getHighlightCard(
  title: string,
  subtitle?: string,
  accentColor: string = emailColors.primary
): string {
  return `
    <div style="background: linear-gradient(135deg, ${accentColor}08 0%, ${accentColor}15 100%); border: 1px solid ${accentColor}20; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
      <p style="font-family: ${emailFonts.heading}; font-size: 20px; font-weight: 700; color: ${emailColors.heading}; margin: 0 0 8px 0;">${title}</p>
      ${subtitle ? `<p style="color: ${emailColors.textLight}; font-size: 14px; margin: 0;">${subtitle}</p>` : ''}
    </div>
  `;
}
