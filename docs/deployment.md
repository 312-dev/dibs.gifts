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

The application requires a scheduled job to permanently delete accounts after the 7-day grace period.

### Endpoint

```
POST /api/cron/cleanup-deleted-accounts
Authorization: Bearer YOUR_CRON_SECRET
```

### Configuration Options

#### Option A: Vercel Cron (if using Vercel)

Create `vercel.json` in the app directory:

```json
{
  "crons": [
    {
      "path": "/api/cron/cleanup-deleted-accounts",
      "schedule": "0 2 * * *"
    }
  ]
}
```

Note: Vercel Cron requires the Pro plan. The cron endpoint still requires authorization - see [Vercel Cron documentation](https://vercel.com/docs/cron-jobs) for header configuration.

#### Option B: GitHub Actions

Create `.github/workflows/cron-cleanup.yml`:

```yaml
name: Cleanup Deleted Accounts

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM UTC
  workflow_dispatch:  # Allow manual trigger

jobs:
  cleanup:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger cleanup endpoint
        run: |
          curl -X POST "${{ secrets.APP_URL }}/api/cron/cleanup-deleted-accounts" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            -H "Content-Type: application/json"
```

Add `APP_URL` and `CRON_SECRET` to your GitHub repository secrets.

#### Option C: External Cron Service

Use a service like [cron-job.org](https://cron-job.org), [EasyCron](https://www.easycron.com), or [Render Cron](https://render.com/docs/cronjobs):

- **URL**: `https://your-domain.com/api/cron/cleanup-deleted-accounts`
- **Method**: POST
- **Header**: `Authorization: Bearer YOUR_CRON_SECRET`
- **Schedule**: Daily (recommended: 2 AM in your timezone)

### Health Check

You can verify the cron endpoint is working with a GET request:

```bash
curl -X GET "https://your-domain.com/api/cron/cleanup-deleted-accounts" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

This returns status information without performing any deletions.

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

## 6. Hosting Platforms

### Vercel (Recommended for Next.js)

1. Connect your GitHub repository
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch
4. Configure Vercel Cron for scheduled jobs (Pro plan required)

### Railway / Render / Fly.io

1. Create a PostgreSQL database
2. Create a web service from your repository
3. Set environment variables
4. Configure external cron service for scheduled jobs

### Self-Hosted (Docker)

A production Dockerfile would need to be created. The current `docker-compose.yml` is for local development only.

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
