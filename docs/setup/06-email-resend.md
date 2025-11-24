# Step 6: Email Setup (Resend)

This guide walks you through setting up Resend for transactional emails.

---

## Why Resend?

- **Simple setup:** No sandbox mode, just verify domain and send
- **Free tier:** 3,000 emails/month free
- **Great DX:** Modern API and dashboard
- **High deliverability:** Built-in DKIM, SPF support
- **No AWS complexity:** No IAM, no production access requests

---

## Create Resend Account

1. Go to [resend.com](https://resend.com)
2. Click **Get Started**
3. Sign up with GitHub or email
4. Verify your email address

---

## Add Your Domain

### 1. Navigate to Domains

1. In Resend dashboard, click **Domains** in the left sidebar
2. Click **Add Domain**
3. Enter your domain: `yourdomain.com`
4. Click **Add**

### 2. Get DNS Records

After adding, you'll see DNS records to add:

| Type | Name | Value |
|------|------|-------|
| MX | `send.yourdomain.com` | `feedback-smtp.resend.com` (priority 10) |
| TXT | `send.yourdomain.com` | `v=spf1 include:amazonses.com ~all` |
| TXT | `resend._domainkey.yourdomain.com` | (DKIM key provided by Resend) |

### 3. Add Records to DNS

Add these records in your DNS provider (Cloudflare). See [Step 7](07-cloudflare-dns.md) for detailed instructions.

### 4. Wait for Verification

- Domain verification typically takes 5-15 minutes
- Check status in Resend dashboard under **Domains**
- Status will change from "Pending" to "Verified"

---

## Add DMARC Record (Recommended)

Add a DMARC record for better deliverability:

| Type | Name | Value |
|------|------|-------|
| TXT | `_dmarc.yourdomain.com` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com` |

**DMARC Policies:**
- `p=none` - Monitor only (start here)
- `p=quarantine` - Send suspicious mail to spam
- `p=reject` - Block suspicious mail entirely

---

## Get API Key

### 1. Create API Key

1. In Resend dashboard, click **API Keys** in the left sidebar
2. Click **Create API Key**
3. Enter a name: `dibgifts-production`
4. Select permission: **Full access** (or scope to your domain)
5. Click **Add**

### 2. Copy API Key

You'll see your API key: `re_xxxxxxxxxxxxxxxxxxxxxxxxx`

**Copy this immediately!** It won't be shown again.

---

## Environment Variables

Add these to your application configuration:

```bash
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx
EMAIL_FROM="dib.gifts <noreply@yourdomain.com>"
```

**Important:** The `EMAIL_FROM` address must use your verified domain.

---

## Test Email Sending

### Using the Resend Dashboard

1. Go to **Emails** in the sidebar
2. Click **Send Test Email**
3. Enter recipient and test

### Using Node.js

```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

const { data, error } = await resend.emails.send({
  from: 'dib.gifts <noreply@yourdomain.com>',
  to: 'test@example.com',
  subject: 'Test Email',
  text: 'This is a test email from the DibGifts app.',
});

if (error) {
  console.error('Failed to send:', error);
} else {
  console.log('Sent:', data.id);
}
```

---

## Monitor Email Sending

### Resend Dashboard

View sending statistics:
1. Go to Resend dashboard
2. Click **Emails** to see sent emails
3. Click **Logs** for detailed delivery info
4. View bounces, opens, clicks

### Webhook Notifications (Optional)

Configure webhooks for events:
1. Go to **Webhooks** in sidebar
2. Add endpoint URL
3. Select events: `email.delivered`, `email.bounced`, etc.

---

## Sending Limits

### Free Tier
- 3,000 emails/month
- 100 emails/day

### Pro Plan ($20/month)
- 50,000 emails/month
- No daily limit

### Check Your Usage

View current usage in Resend dashboard under **Overview**.

---

## Cost Estimate

| Plan | Volume | Cost |
|------|--------|------|
| Free | 3,000 emails/month | $0 |
| Pro | 50,000 emails/month | $20/month |
| Scale | 100,000+ emails/month | Custom |

---

## Troubleshooting

### "Domain not verified"

- Check DNS records are correct
- Wait 15-30 minutes for propagation
- Use Resend dashboard to re-check verification

### "API key invalid"

- Check key is copied correctly (starts with `re_`)
- Ensure no extra spaces
- Regenerate key if needed

### Emails Going to Spam

- Ensure domain is verified
- Add DMARC record to DNS
- Check email content for spam triggers
- Warm up sending gradually

### "Sending to unverified email" (before domain verified)

- Use `onboarding@resend.dev` as the FROM address for testing
- Or send to `delivered@resend.dev` to test

---

## Checklist

- [ ] Resend account created
- [ ] Domain added in Resend dashboard
- [ ] DNS records added:
  - [ ] MX record
  - [ ] SPF (TXT) record
  - [ ] DKIM (TXT) record
  - [ ] DMARC (TXT) record (recommended)
- [ ] Domain verified in Resend console
- [ ] API key created and saved
- [ ] Test email sent successfully
- [ ] Environment variables configured:
  - [ ] `RESEND_API_KEY`
  - [ ] `EMAIL_FROM`

---

## Next Step

[Step 7: DNS Setup (Cloudflare)](07-cloudflare-dns.md)
