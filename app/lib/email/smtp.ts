import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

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
  const subject = 'Sign in to dib.gifts';
  const text = `Click this link to sign in to your account:\n\n${magicLink}\n\nThis link will expire in 24 hours.`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: 'Nunito', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
        }
        h2 {
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          font-weight: 600;
        }
        .button {
          display: inline-block;
          padding: 12px 24px;
          background-color: #4F46E5;
          color: white;
          text-decoration: none;
          border-radius: 6px;
          margin: 20px 0;
          font-weight: 600;
        }
        .footer {
          margin-top: 40px;
          font-size: 12px;
          color: #666;
        }
      </style>
    </head>
    <body>
      <h2>Sign in to dib.gifts</h2>
      <p>Click the button below to sign in to your account:</p>
      <a href="${magicLink}" class="button">Sign In</a>
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all; color: #4F46E5;">${magicLink}</p>
      <div class="footer">
        <p>This link will expire in 24 hours.</p>
        <p>If you didn't request this email, you can safely ignore it.</p>
      </div>
    </body>
    </html>
  `;

  return sendEmail({ to: email, subject, text, html });
}
