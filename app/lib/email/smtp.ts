import { Resend } from 'resend';
import {
  emailColors,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
  getEmailIconSection,
  getActionButtonWithFallback,
} from './branding';
import { devLog, devError, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';

let resend: Resend | null = null;

function getResendClient() {
  if (resend) return resend;
  resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
}

export interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(options: EmailOptions) {
  const client = getResendClient();

  // Only log email addresses in development
  devLog('[EMAIL] Attempting to send email to:', options.to, 'subject:', options.subject);

  if (!process.env.RESEND_API_KEY) {
    console.error('[EMAIL] Email service not configured');
    return { success: false, error: new Error('Email service not configured') };
  }

  try {
    const { data, error } = await client.emails.send({
      from: process.env.EMAIL_FROM || 'dib.gifts <noreply@dibgifts.com>',
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html || options.text,
    });

    if (error) {
      // Only log email addresses in development
      devError('[EMAIL] Failed to send email:', {
        message: error.message,
        name: error.name,
        to: options.to,
      });
      // Production-safe error log without PII
      if (process.env.NODE_ENV !== 'development') {
        console.error('[EMAIL] Failed to send email:', sanitizeErrorForLog(error));
      }
      return { success: false, error };
    }

    devLog('[EMAIL] Email sent successfully, messageId:', data?.id);
    return { success: true, messageId: data?.id };
  } catch (error) {
    // Only log email addresses in development
    devError('[EMAIL] Exception while sending email:', {
      error: error instanceof Error ? error.message : String(error),
      to: options.to,
    });
    // Production-safe error log without PII or stack traces
    if (process.env.NODE_ENV !== 'development') {
      console.error('[EMAIL] Exception while sending email:', sanitizeErrorForLog(error));
    }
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

      <div class="email-body">
        ${getEmailIconSection('🔑', 'Sign in to dib.gifts', 'there')}

        <div class="message-box">
          <p class="message">
            Click the button below to securely sign in to your account. No password needed!
          </p>
        </div>

        ${getActionButtonWithFallback(magicLink, 'Sign In', accentColor)}

        <div class="expiry-wrapper">
          <span class="expiry-notice">This link will expire in 24 hours.</span>
        </div>

        <div class="warning-box">
          If you didn't request this email, you can safely ignore it.
        </div>
      </div>

      ${getEmailFooter()}
    </div>
  `;

  const html = wrapEmailHtml('Sign in to dib.gifts', styles, bodyContent);

  return sendEmail({ to: email, subject, text, html });
}
