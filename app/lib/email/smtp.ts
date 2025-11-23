import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import {
  emailColors,
  emailFonts,
  emailSizing,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
  getEmailIconSection,
  getActionButtonWithFallback,
} from './branding';

let transporter: Transporter | null = null;

/**
 * Get or create the email transporter.
 *
 * SECURITY: Uses STARTTLS for encryption on port 587, or implicit TLS on port 465.
 * The 'secure' option is set based on the port:
 * - Port 465: true (implicit TLS)
 * - Port 587: false (STARTTLS upgrade)
 */
export async function getEmailTransporter() {
  if (transporter) return transporter;

  const port = parseInt(process.env.SMTP_PORT || '587');

  // Port 465 uses implicit TLS, other ports use STARTTLS
  const useImplicitTLS = port === 465;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: useImplicitTLS,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    // Require TLS for non-implicit TLS connections (STARTTLS)
    requireTLS: !useImplicitTLS,
    tls: {
      // Reject unauthorized certificates in production
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });

  return transporter;
}

export interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(options: EmailOptions) {
  const transporter = await getEmailTransporter();

  const mailOptions = {
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html || options.text,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    // Log without exposing sensitive details
    console.error('[EMAIL] Failed to send email');
    return { success: false, error };
  }
}

export async function sendMagicLinkEmail(email: string, magicLink: string) {
  const subject = '🔑 Sign in to dib.gifts';
  const text = `Sign in to dib.gifts

Click this link to sign in to your account:
${magicLink}

This link will expire in 24 hours.

If you didn't request this email, you can safely ignore it.

---
This email was sent from dib.gifts`;

  const baseUrl = getBaseUrl();
  const accentColor = emailColors.primary;

  const styles = getBaseEmailStyles(accentColor);

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      ${getEmailIconSection('🔑', 'Sign in to dib.gifts', 'there')}

      <div class="message-box">
        <p class="message">
          Click the button below to securely sign in to your account. No password needed!
        </p>
      </div>

      ${getActionButtonWithFallback(magicLink, 'Sign In', accentColor)}

      <p class="expiry-notice">
        This link will expire in 24 hours.
      </p>

      <div class="warning-box">
        If you didn't request this email, you can safely ignore it.
      </div>

      ${getEmailFooter()}
    </div>
  `;

  const html = wrapEmailHtml('Sign in to dib.gifts', styles, bodyContent);

  return sendEmail({ to: email, subject, text, html });
}
