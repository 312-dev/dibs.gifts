# Step 10: Final Verification

Congratulations on completing the setup! This guide walks you through verifying everything works correctly.

---

## Pre-Flight Checklist

Before testing, confirm all services are set up:

### Infrastructure

- [ ] DigitalOcean account active
- [ ] Container registry created
- [ ] Managed PostgreSQL running
- [ ] Spaces bucket created with CDN
- [ ] App Platform app deployed

### External Services

- [ ] AWS SES domain verified
- [ ] SES production access granted
- [ ] Cloudflare domain active
- [ ] DNS records configured

### GitHub

- [ ] All secrets configured
- [ ] Workflows exist and enabled

---

## 1. Health Check

### Test Health Endpoint

```bash
curl https://yourdomain.com/api/health
```

**Expected response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Verify via Browser

Open `https://yourdomain.com/api/health` in your browser.

---

## 2. SSL/TLS Verification

### Check Certificate

```bash
# Check SSL certificate
curl -vI https://yourdomain.com 2>&1 | grep -E "SSL|subject|issuer"
```

### SSL Labs Test

1. Go to [ssllabs.com/ssltest](https://www.ssllabs.com/ssltest/)
2. Enter your domain
3. Wait for analysis
4. **Expected:** Grade A or A+

### Verify HTTPS Redirect

```bash
# Should redirect to HTTPS
curl -I http://yourdomain.com
```

**Expected:** `301 Moved Permanently` with `Location: https://yourdomain.com/`

---

## 3. Security Headers

### Check Headers

```bash
curl -I https://yourdomain.com
```

**Expected headers:**
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Strict-Transport-Security: max-age=...`
- `X-XSS-Protection: 1; mode=block`

### Security Headers Test

1. Go to [securityheaders.com](https://securityheaders.com)
2. Enter your domain
3. **Expected:** Grade A or better

---

## 4. Application Functionality

### User Registration

1. Visit `https://yourdomain.com`
2. Click "Sign Up" or "Register"
3. Enter test email and password
4. Submit registration
5. **Expected:** Account created (or verification email sent)

### Email Delivery

1. Complete registration
2. Check email inbox (and spam folder)
3. **Expected:** Verification email received
4. Click verification link
5. **Expected:** Email verified, can log in

### Login

1. Navigate to login page
2. Enter credentials
3. Submit
4. **Expected:** Successfully logged in, redirected to dashboard

### File Upload

1. Log in
2. Navigate to profile or group settings
3. Upload an avatar/banner image
4. **Expected:** Image uploads and displays correctly
5. Verify image loads from CDN URL

---

## 5. Database Verification

### Check Connection

```bash
# Connect to database (from local with access)
psql "YOUR_DATABASE_URL"

# Check tables exist
\dt

# Check user count
SELECT COUNT(*) FROM "user";
```

### Via App Platform Console

1. Go to App Platform > your app
2. Click **Console**
3. Run:

```bash
npm run migration:list
```

**Expected:** All migrations show as "applied"

---

## 6. Cron Job Verification

### Test Manually

```bash
# Health check (GET)
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://yourdomain.com/api/cron/cleanup-deleted-accounts

# Execute cleanup (POST)
curl -X POST \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json" \
  https://yourdomain.com/api/cron/cleanup-deleted-accounts
```

**Expected:** 200 OK with JSON response

### Test via GitHub Actions

1. Go to **Actions** tab
2. Select **Scheduled Jobs**
3. Click **Run workflow**
4. Select "cleanup-deleted-accounts"
5. Click **Run workflow**
6. **Expected:** Workflow completes successfully

---

## 7. CI/CD Verification

### Trigger Deploy

1. Make a small change (e.g., update a comment)
2. Commit and push to main:

```bash
git add .
git commit -m "Test CI/CD pipeline"
git push origin main
```

3. Go to **Actions** tab
4. Watch the workflow run
5. **Expected:** All jobs complete successfully:
   - Validate ✓
   - Build and Push ✓
   - Deploy ✓
   - Migrate ✓

---

## 8. Performance Check

### Page Load Speed

1. Go to [PageSpeed Insights](https://pagespeed.web.dev/)
2. Enter your domain
3. **Target:** Mobile score > 70, Desktop > 80

### CDN Verification

```bash
# Check if assets are served from CDN
curl -I https://yourdomain.com/_next/static/chunks/main.js

# Look for:
# cf-cache-status: HIT (Cloudflare cache)
```

---

## 9. Rate Limiting Test

### Test Auth Rate Limit

```bash
# Make multiple rapid requests
for i in {1..15}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    https://yourdomain.com/api/auth/session
done
```

**Expected:** After 10 requests, should start getting 429 (Too Many Requests) or Cloudflare challenge.

---

## 10. Monitoring Setup

### Uptime Monitoring

Set up free uptime monitoring:

1. Go to [UptimeRobot](https://uptimerobot.com) (free tier: 50 monitors)
2. Create account
3. Add new monitor:
   - Type: HTTPS
   - URL: `https://yourdomain.com/api/health`
   - Interval: 5 minutes
4. Configure alerts (email, Slack, etc.)

### Error Tracking (Optional)

Consider adding Sentry for error tracking:

1. Sign up at [sentry.io](https://sentry.io)
2. Create a Next.js project
3. Install SDK:

```bash
cd app
npm install @sentry/nextjs
npx @sentry/wizard -i nextjs
```

4. Add `SENTRY_DSN` to environment variables

---

## Troubleshooting Common Issues

### Site Not Loading

1. Check DNS propagation: [dnschecker.org](https://dnschecker.org)
2. Verify Cloudflare is active (orange cloud)
3. Check App Platform status
4. View App Platform logs

### Emails Not Sending

1. Verify SES is out of sandbox mode
2. Check SMTP credentials are correct
3. Verify domain is verified in SES
4. Check application logs for SMTP errors

### Images Not Loading

1. Check Spaces bucket permissions
2. Verify CDN is enabled
3. Check CORS configuration
4. Verify S3 credentials in environment

### 502 Bad Gateway

1. Check App Platform logs
2. Verify health check is passing
3. Check for out-of-memory errors
4. Verify database connection

### Slow Performance

1. Check database query performance
2. Verify CDN is caching static assets
3. Review Cloudflare analytics
4. Consider upgrading instance size

---

## Production Security Checklist

Complete the security checklist before going live:

- [ ] All secrets are production values (not development)
- [ ] `NEXTAUTH_SECRET` is cryptographically random
- [ ] `ENCRYPTION_KEY` is unique and saved securely
- [ ] Database uses SSL (`?sslmode=require`)
- [ ] HTTPS is enforced everywhere
- [ ] Security headers are configured
- [ ] Rate limiting is active
- [ ] SES is in production mode
- [ ] Cloudflare security settings configured
- [ ] No sensitive data in logs

See [../security/deployment-checklist.md](../security/deployment-checklist.md) for the complete security checklist.

---

## Go-Live Checklist

Final steps before announcing your site:

- [ ] All verification tests pass
- [ ] Test user registration flow
- [ ] Test core features (create wishlist, add items, claim items)
- [ ] Email notifications working
- [ ] File uploads working
- [ ] Uptime monitoring configured
- [ ] Backup strategy confirmed
- [ ] Emergency contact plan in place

---

## Post-Launch Tasks

### First Week

- [ ] Monitor error logs daily
- [ ] Check Cloudflare analytics
- [ ] Monitor database performance
- [ ] Review SES sending statistics
- [ ] Respond to user feedback

### First Month

- [ ] Run `npm audit` and update vulnerable packages
- [ ] Review and optimize slow queries
- [ ] Analyze user behavior
- [ ] Plan feature improvements

### Ongoing

- [ ] Weekly security monitoring
- [ ] Monthly dependency updates
- [ ] Quarterly security review
- [ ] Regular backup testing

---

## Congratulations!

You've successfully set up and deployed the DibGifts application!

### Summary of What You've Built

- Production-ready Next.js application
- Managed PostgreSQL database with automatic backups
- S3-compatible file storage with CDN
- Transactional email via Amazon SES
- Global CDN and DDoS protection via Cloudflare
- Automated CI/CD with GitHub Actions
- Scheduled maintenance jobs

### Total Monthly Cost

| Service | Cost |
|---------|------|
| App Platform | $5-12 |
| Managed PostgreSQL | $15 |
| Spaces + CDN | $5 |
| Amazon SES | ~$1-5 |
| Cloudflare | Free |
| GitHub Actions | Free |
| **Total** | **$26-42/mo** |

---

## Need Help?

- Review the [troubleshooting sections](#troubleshooting-common-issues) in each guide
- Check the [deployment documentation](../deployment.md)
- Review [security configuration](../security/cloudflare-config.md)
- Check GitHub Issues for known problems

---

## Quick Reference

### Important URLs

| Service | URL |
|---------|-----|
| Your App | `https://yourdomain.com` |
| DigitalOcean | [cloud.digitalocean.com](https://cloud.digitalocean.com) |
| Cloudflare | [dash.cloudflare.com](https://dash.cloudflare.com) |
| AWS Console | [console.aws.amazon.com](https://console.aws.amazon.com) |
| GitHub Actions | `https://github.com/user/repo/actions` |

### Useful Commands

```bash
# Check app status
doctl apps list

# View app logs
doctl apps logs YOUR_APP_ID --type run

# Check database status
doctl databases list

# Trigger deployment
doctl apps create-deployment YOUR_APP_ID

# Run migrations manually
cd app && npm run migration:up
```
