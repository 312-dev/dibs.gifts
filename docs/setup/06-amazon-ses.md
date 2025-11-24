# Step 6: Email Setup (Amazon SES)

This guide walks you through setting up Amazon Simple Email Service (SES) for transactional emails.

---

## Why Amazon SES?

- **Cost-effective:** $0.10 per 1,000 emails
- **High deliverability:** Industry-standard reputation
- **Reliable:** 99.9% SLA
- **Scalable:** No infrastructure to manage
- **Required features:** DKIM, SPF, DMARC support

**Alternative:** If you prefer simpler setup, consider [Resend](https://resend.com) (3,000 free emails/month) or [SendGrid](https://sendgrid.com).

---

## Create AWS Account

If you don't have an AWS account:

1. Go to [aws.amazon.com](https://portal.aws.amazon.com/billing/signup)
2. Click **Create an AWS Account**
3. Follow the sign-up process
4. Verify your email and phone number
5. Add a payment method
6. Select the **Basic support - Free** plan

---

## Navigate to Amazon SES

### 1. Open SES Console

1. Sign in to [AWS Console](https://console.aws.amazon.com)
2. Search for "SES" in the search bar
3. Click **Amazon Simple Email Service**

### 2. Select Region

Choose a region close to your users. SES is available in:
- US East (N. Virginia) - `us-east-1`
- US West (Oregon) - `us-west-2`
- EU (Ireland) - `eu-west-1`
- EU (Frankfurt) - `eu-central-1`
- Asia Pacific (Mumbai) - `ap-south-1`
- Asia Pacific (Sydney) - `ap-southeast-2`

**Note:** Use the same region consistently for all SES operations.

---

## Verify Your Domain

Domain verification proves you own the domain and enables DKIM signing.

### 1. Add Domain Identity

1. In SES console, click **Identities** in the left sidebar
2. Click **Create identity**
3. Select **Domain**
4. Enter your domain: `yourdomain.com`
5. Check **Use a custom MAIL FROM domain** (optional but recommended)
   - MAIL FROM subdomain: `mail.yourdomain.com`
6. Click **Create identity**

### 2. Get DNS Records

After creating, you'll see DNS records to add:

#### DKIM Records (3 CNAME records)

| Type | Name | Value |
|------|------|-------|
| CNAME | `xxxxxxxxxxxx._domainkey.yourdomain.com` | `xxxxxxxxxxxx.dkim.amazonses.com` |
| CNAME | `yyyyyyyyyyyy._domainkey.yourdomain.com` | `yyyyyyyyyyyy.dkim.amazonses.com` |
| CNAME | `zzzzzzzzzzzz._domainkey.yourdomain.com` | `zzzzzzzzzzzz.dkim.amazonses.com` |

#### MAIL FROM Records (if configured)

| Type | Name | Value |
|------|------|-------|
| MX | `mail.yourdomain.com` | `10 feedback-smtp.us-east-1.amazonses.com` |
| TXT | `mail.yourdomain.com` | `v=spf1 include:amazonses.com ~all` |

### 3. Add Records to DNS

Add these records in your DNS provider (Cloudflare). See [Step 7](07-cloudflare-dns.md) for detailed instructions.

### 4. Wait for Verification

- Domain verification typically takes 15-30 minutes
- DKIM verification can take up to 72 hours
- Check status in SES console under **Identities**

---

## Add SPF and DMARC Records

These improve email deliverability.

### SPF Record

If not using custom MAIL FROM, add to your root domain:

| Type | Name | Value |
|------|------|-------|
| TXT | `yourdomain.com` | `v=spf1 include:amazonses.com ~all` |

### DMARC Record

| Type | Name | Value |
|------|------|-------|
| TXT | `_dmarc.yourdomain.com` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com` |

**DMARC Policies:**
- `p=none` - Monitor only (start here)
- `p=quarantine` - Send suspicious mail to spam
- `p=reject` - Block suspicious mail entirely

---

## Request Production Access

By default, SES is in **sandbox mode**, which limits you to:
- Only verified email addresses
- 200 emails per 24 hours
- 1 email per second

### 1. Request Production Access

1. In SES console, click **Account dashboard**
2. Click **Request production access**
3. Fill out the form:

| Field | Value |
|-------|-------|
| **Mail type** | Transactional |
| **Website URL** | `https://yourdomain.com` |
| **Use case description** | See example below |
| **Additional contacts** | Your support email |
| **Preferred contact language** | English |
| **Acknowledgment** | Check the box |

#### Example Use Case Description:

```
We are launching a family gift coordination application (dib.gifts) that helps
families coordinate gift-giving for holidays and special occasions.

Email types we will send:
- Account verification emails
- Password reset requests
- Group invitation notifications
- Dib (claim) notifications when someone claims a wishlist item
- Event reminder emails

We implement the following best practices:
- Double opt-in for marketing emails (users must confirm subscription)
- Clear unsubscribe links in all emails
- Proper List-Unsubscribe headers
- Low-volume transactional emails only
- No purchased lists or cold emails

Expected volume: 100-500 emails per month initially, growing with user base.
We comply with CAN-SPAM and GDPR regulations.
```

### 2. Wait for Approval

- AWS typically responds within 24 hours
- You may receive follow-up questions
- Once approved, you can send to any email address

---

## Create SMTP Credentials

### 1. Generate Credentials

1. In SES console, click **SMTP settings** in the left sidebar
2. Click **Create SMTP credentials**
3. Enter a name: `dibgifts-smtp`
4. Click **Create user**

### 2. Download Credentials

You'll see:
- **SMTP username:** `AKIAXXXXXXXXXXXXXXXX`
- **SMTP password:** (long string, shown once)

**Download or copy these immediately!** The password won't be shown again.

### 3. Note SMTP Server Details

| Setting | Value |
|---------|-------|
| **Server** | `email-smtp.us-east-1.amazonaws.com` |
| **Port** | `587` (TLS) or `465` (SSL) |
| **Username** | Your SMTP username |
| **Password** | Your SMTP password |

**Note:** Replace `us-east-1` with your SES region.

---

## Environment Variables

Add these to your application configuration:

```bash
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=AKIAXXXXXXXXXXXXXXXX
SMTP_PASS=XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
SMTP_FROM="DibGifts <noreply@yourdomain.com>"
```

**Important:** The `SMTP_FROM` address must use your verified domain.

---

## Test Email Sending

### Using AWS CLI

```bash
# Configure AWS CLI (if not done)
aws configure
# Enter your AWS Access Key ID and Secret

# Send test email (sandbox mode - must use verified address)
aws ses send-email \
  --from "noreply@yourdomain.com" \
  --destination "ToAddresses=your-verified-email@example.com" \
  --message "Subject={Data=Test Email},Body={Text={Data=This is a test email from Amazon SES.}}" \
  --region us-east-1
```

### Using Node.js

```typescript
import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // true for 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

await transporter.sendMail({
  from: process.env.SMTP_FROM,
  to: 'test@example.com',
  subject: 'Test Email',
  text: 'This is a test email from the DibGifts app.',
});
```

---

## Monitor Email Sending

### SES Dashboard

View sending statistics:
1. Go to SES console
2. Click **Account dashboard**
3. View:
   - Send quota
   - Sending rate
   - Bounces and complaints

### Set Up Notifications (Recommended)

Configure SNS notifications for bounces and complaints:

1. In SES, click **Identities**
2. Select your domain
3. Go to **Notifications** tab
4. Set up SNS topics for:
   - Bounces
   - Complaints
   - Deliveries (optional)

---

## Sending Limits

### Sandbox Mode
- 200 emails per 24 hours
- 1 email per second
- Only to verified addresses

### Production Mode (After Approval)
- Starting quota: ~50,000 emails per 24 hours
- Increases automatically based on usage
- Send to any email address

### Check Your Limits

```bash
aws ses get-send-quota --region us-east-1

# Output:
# {
#     "Max24HourSend": 50000.0,
#     "MaxSendRate": 14.0,
#     "SentLast24Hours": 123.0
# }
```

---

## Cost Estimate

| Volume | Cost |
|--------|------|
| 1,000 emails/month | $0.10 |
| 10,000 emails/month | $1.00 |
| 50,000 emails/month | $5.00 |

Plus $0.12 per GB of attachments (if any).

---

## Troubleshooting

### "Email address not verified"

- In sandbox mode, both sender AND recipient must be verified
- Request production access to send to any address
- Verify recipient email: SES > Identities > Create identity > Email

### "Access denied"

- Check IAM permissions for your user
- SMTP credentials are different from IAM credentials
- Regenerate SMTP credentials if needed

### "Domain not verified"

- Check DNS records are correct
- Wait up to 72 hours for propagation
- Use SES console to re-check verification

### "Message rejected"

- Check for spam triggers in content
- Verify FROM address uses verified domain
- Check sending limits haven't been exceeded

### Emails Going to Spam

- Ensure DKIM is verified (check SES console)
- Add SPF record to DNS
- Add DMARC record to DNS
- Warm up sending gradually
- Monitor bounce/complaint rates

---

## Alternative: Resend

If SES setup is too complex, consider Resend:

### 1. Sign Up

1. Go to [resend.com](https://resend.com)
2. Create account
3. Get API key from dashboard

### 2. Configure

```bash
# Using Resend SMTP
SMTP_HOST=smtp.resend.com
SMTP_PORT=587
SMTP_USER=resend
SMTP_PASS=re_xxxxxxxxxxxx
SMTP_FROM="DibGifts <noreply@yourdomain.com>"
```

### 3. Verify Domain

Follow Resend's domain verification process (similar to SES).

---

## Checklist

- [ ] AWS account created
- [ ] Domain identity created in SES
- [ ] DKIM records added to DNS
- [ ] SPF record added to DNS
- [ ] DMARC record added to DNS
- [ ] Domain verified in SES console
- [ ] Production access requested (and approved)
- [ ] SMTP credentials created
- [ ] Test email sent successfully
- [ ] Environment variables documented:
  - [ ] `SMTP_HOST`
  - [ ] `SMTP_PORT`
  - [ ] `SMTP_USER`
  - [ ] `SMTP_PASS`
  - [ ] `SMTP_FROM`

---

## Next Step

[Step 7: DNS Setup (Cloudflare)](07-cloudflare-dns.md)
