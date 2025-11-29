# Production Deployment Guide

This document outlines the requirements and steps for deploying dib.gifts to production.

## 1. Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `NEXTAUTH_URL` | Full URL of your deployment | `https://dib.gifts` |
| `NEXTAUTH_SECRET` | 32+ character random string for session encryption | Use `openssl rand -base64 32` |
| `ENCRYPTION_KEY` | 32-character key for encrypting sensitive data (shipping addresses) | Use `openssl rand -base64 24 \| head -c 32` |
| `RESEND_API_KEY` | Resend API key for email | `re_xxxxxxxxx` |
| `EMAIL_FROM` | Sender email address | `dib.gifts <noreply@dib.gifts>` |
| `CRON_SECRET` | Secret token for authenticating cron job requests | Use `openssl rand -base64 32` |

### Push Notifications (VAPID Keys)

To enable browser push notifications, you need to generate VAPID keys:

```bash
npx web-push generate-vapid-keys
```

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key (shared with browser) | `BIT7vB5bYF...` |
| `VAPID_PRIVATE_KEY` | VAPID private key (keep secret) | `6W2Vxrqs...` |
| `VAPID_SUBJECT` | Contact email for push service | `mailto:admin@dib.gifts` |

**Important:**
- Generate your own keys for production - do not reuse development keys
- The public key is safe to expose in the browser
- The private key must be kept secret on the server

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_UNSPLASH_ACCESS_KEY` | Unsplash API key for banner images | None |
| `OPENGRAPH_API_KEY` | OpenGraph.io API key for URL metadata extraction | None |
| `PORT` | Port to run the server on | `3000` |

## 2. Database Setup

### Initial Setup

```bash
# Run migrations to create/update the database schema
npm run migration:up
```

### Migration Strategy for DigitalOcean

When using DigitalOcean Managed PostgreSQL with connection pooling:

1. **Use direct connection (port 25060) for migrations** - Connection poolers don't support MikroORM's `ensureDatabase` check
2. **Use pool connection (port 25061) for runtime** - Better connection management for the app

**Environment Variables:**
- `DATABASE_URL` - Pool connection string (port 25061) for runtime
- `DATABASE_URL_DIRECT` - Direct connection string (port 25060) for migrations

**Run migrations with direct connection:**
```bash
# Uses DATABASE_URL_DIRECT environment variable
npm run migration:up:direct
```

### Migration Strategy (General)

1. Always run migrations before deploying new code
2. Migrations are located in `app/migrations/`
3. Use `npm run migration:list` to see pending migrations
4. Use `npm run migration:down` to rollback (use with caution)

### Backup Recommendations

- Set up automated daily backups of your PostgreSQL database
- Keep at least 7 days of backup history
- Test restore procedures periodically

## 3. Scheduled Jobs (Cron)

The application uses GitHub Actions to run scheduled jobs daily at 2 AM UTC. All endpoints require Bearer token authentication.

### Cron Endpoints

| Endpoint | Purpose |
|----------|---------|
| `/api/cron/cleanup-deleted-accounts` | Permanently delete accounts after 7-day grace period |
| `/api/cron/cleanup-birthday-wishlists` | Clean up birthday wishlists 7 days after birthday |
| `/api/cron/cleanup-rate-limits` | Remove expired rate limit records |
| `/api/cron/send-event-reminders` | Send 7-day and 1-day event notifications |

### GitHub Actions Setup

The cron workflow is located at `.github/workflows/cron.yml` and runs all jobs daily.

**Required GitHub Secrets:**
- `APP_URL_DIRECT` - Your DigitalOcean App Platform URL (bypasses Cloudflare)
- `CRON_SECRET` - Same value as `CRON_SECRET` env var in your app

### Manual Triggering

1. Go to **Actions** tab in GitHub
2. Select **Scheduled Jobs** workflow
3. Click **Run workflow**
4. Choose which job to run (or `all`)

### Health Checks

Each endpoint supports GET requests to check status without performing mutations:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  "https://your-domain.com/api/cron/cleanup-deleted-accounts"
```

## 4. GDPR Compliance

### Account Deletion

The application implements GDPR-compliant account deletion:

1. **Soft Delete**: When a user requests deletion, their account is marked as deleted with a 7-day grace period
2. **Grace Period**: Users can cancel deletion within 7 days by signing in
3. **Hard Delete**: After 7 days, the cron job permanently deletes all user data

### Data Exported During Deletion

Users can export their data before deletion via `/api/user/export`, which includes:
- Profile information
- Wishlists and items
- Comments and reactions
- Group memberships
- Dibs

### Consent Tracking

The User entity tracks:
- `privacyConsentTimestamp`: When user accepted privacy policy
- `emailConsentTimestamp`: When user opted into marketing emails

## 5. Security Checklist

Before deploying to production:

- [ ] All environment variables are set with production values
- [ ] `NEXTAUTH_SECRET` is a unique, random 32+ character string
- [ ] `ENCRYPTION_KEY` is a unique, random 32-character string
- [ ] `CRON_SECRET` is a unique, random string
- [ ] VAPID keys are generated fresh for production (not reused from dev)
- [ ] HTTPS is enforced (redirect HTTP to HTTPS)
- [ ] Database connection uses SSL (`?sslmode=require` in connection string)
- [ ] SMTP credentials are for a production email service
- [ ] File uploads directory is not publicly accessible (if using local storage)

## 6. Hosting Platform

### DigitalOcean App Platform (Current Setup)

The application is deployed on DigitalOcean App Platform with:
- **App Platform** - Container hosting ($5-12/mo)
- **Managed PostgreSQL** - Database with connection pooling ($15/mo)
- **Spaces** - S3-compatible object storage ($5/mo)
- **GitHub Actions** - CI/CD and scheduled jobs (free)
- **Cloudflare** - DNS, CDN, and DDoS protection (free)

See the [Setup Guide](setup/README.md) for detailed deployment instructions.

## 7. Monitoring Recommendations

- **Error Tracking**: Integrate Sentry or similar for error monitoring
- **Uptime Monitoring**: Use UptimeRobot, Pingdom, or similar
- **Database Monitoring**: Monitor connection pool, query performance
- **Log Aggregation**: Centralize logs for debugging

## 8. Pre-Deployment Checklist

- [ ] Run `npm run build` locally to check for build errors
- [ ] Run `npm run lint` to check for linting issues
- [ ] Test all critical user flows in staging
- [ ] Verify database migrations apply cleanly
- [ ] Verify email sending works with production SMTP
- [ ] Test cron endpoint with authorization header
- [ ] Verify HTTPS certificate is valid
- [ ] Set up database backups
- [ ] Configure monitoring/alerting
- [ ] Test push notifications with production VAPID keys
