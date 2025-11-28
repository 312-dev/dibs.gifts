import {
  emailColors,
  getBaseUrl,
  getBaseEmailStyles,
  wrapEmailHtml,
  getEmailHeader,
  getEmailFooter,
} from '../branding';

export interface SupportRequestEmailOptions {
  name?: string;
  email: string;
  subject: string;
  message: string;
  fromArticle?: string;
}

const SUBJECT_LABELS: Record<string, string> = {
  bug: 'Bug Report',
  feature: 'Feature Request',
  account: 'Account Help',
  other: 'Other Question',
};

export function generateSupportRequestEmail(options: SupportRequestEmailOptions) {
  const { name, email, subject, message, fromArticle } = options;
  const subjectLabel = SUBJECT_LABELS[subject] || subject;
  const displayName = name || 'Anonymous';

  const textContent = `New Support Request

From: ${displayName} (${email})
Type: ${subjectLabel}
${fromArticle ? `Related Article: ${fromArticle}` : ''}

Message:
${message}

---
This message was sent from the dib.gifts Help Center contact form.`;

  const accentColor = emailColors.primary;
  const styles = getBaseEmailStyles(accentColor);

  const bodyContent = `
    <div class="container">
      ${getEmailHeader()}

      <div class="email-body">
        <div style="text-align: center; margin-bottom: 24px;">
          <div class="icon-badge">📬</div>
          <h1>New Support Request</h1>
        </div>

        <!-- Contact Info -->
        <div style="background: ${emailColors.infoBg}; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%;">
            <tr>
              <td style="padding: 8px 0; color: ${emailColors.textLight}; font-size: 14px; width: 120px;">From:</td>
              <td style="padding: 8px 0; color: ${emailColors.text}; font-weight: 600;">${displayName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: ${emailColors.textLight}; font-size: 14px;">Email:</td>
              <td style="padding: 8px 0;">
                <a href="mailto:${email}" style="color: ${emailColors.primary}; text-decoration: none;">${email}</a>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: ${emailColors.textLight}; font-size: 14px;">Category:</td>
              <td style="padding: 8px 0;">
                <span style="display: inline-block; padding: 4px 12px; background: ${accentColor}20; color: ${accentColor}; border-radius: 16px; font-size: 13px; font-weight: 600;">${subjectLabel}</span>
              </td>
            </tr>
            ${fromArticle ? `
            <tr>
              <td style="padding: 8px 0; color: ${emailColors.textLight}; font-size: 14px;">Related Article:</td>
              <td style="padding: 8px 0; color: ${emailColors.text};">${fromArticle}</td>
            </tr>
            ` : ''}
          </table>
        </div>

        <!-- Message -->
        <div class="message-box">
          <p style="font-weight: 600; color: ${emailColors.heading}; margin: 0 0 12px 0;">Message:</p>
          <p class="message" style="white-space: pre-wrap;">${message}</p>
        </div>

        <!-- Reply Button -->
        <div class="action-container">
          <a href="mailto:${email}?subject=Re: ${subjectLabel} - dib.gifts Support" class="action-button" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%); color: #ffffff !important; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 15px;">
            Reply to ${displayName}
          </a>
        </div>
      </div>

      ${getEmailFooter({ customMessage: 'Sent from the dib.gifts Help Center' })}
    </div>
  `;

  const html = wrapEmailHtml('New Support Request', styles, bodyContent);

  return { text: textContent, html };
}
