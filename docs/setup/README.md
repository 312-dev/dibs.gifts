# Production Setup Guide

This guide walks you through setting up the DibGifts (dib.gifts) application from scratch to production deployment.

## Overview

By the end of this guide, you will have:

- A production-ready Next.js application
- Automated CI/CD with GitHub Actions
- DigitalOcean App Platform hosting
- Managed PostgreSQL database
- S3-compatible file storage (DigitalOcean Spaces)
- Transactional email via Resend
- CDN and DDoS protection via Cloudflare

**Estimated setup time:** 2-4 hours
**Monthly cost:** ~$26-42/month

---

## Table of Contents

| Step | Document | Description |
|------|----------|-------------|
| 1 | [Prerequisites](01-prerequisites.md) | Required accounts, tools, and domain |
| 2 | [GitHub Repository](02-github-repository.md) | Fork/clone and configure the repository |
| 3 | [DigitalOcean Account](03-digitalocean-account.md) | Create account and generate API tokens |
| 4 | [Database Setup](04-database-setup.md) | Create managed PostgreSQL cluster |
| 5 | [File Storage (Spaces)](05-spaces-storage.md) | Set up S3-compatible object storage |
| 6 | [Email (Resend)](06-email-resend.md) | Configure transactional email |
| 7 | [DNS (Cloudflare)](07-cloudflare-dns.md) | Set up DNS, SSL, and CDN |
| 8 | [App Platform Deploy](08-app-platform-deploy.md) | Deploy the application |
| 9 | [GitHub Actions](09-github-actions.md) | Configure CI/CD and scheduled jobs |
| 10 | [Final Verification](10-final-verification.md) | Test everything works |

---

## Quick Reference

### Environment Variables

All required environment variables for production:

```bash
# Application
NODE_ENV=production
NEXTAUTH_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://user:pass@host:port/db?sslmode=require

# Authentication & Security
NEXTAUTH_SECRET=<openssl rand -base64 32>
ENCRYPTION_KEY=<openssl rand -base64 24 | head -c 32>
CRON_SECRET=<openssl rand -base64 32>

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM="dib.gifts <noreply@yourdomain.com>"

# File Storage (DigitalOcean Spaces)
STORAGE_PROVIDER=s3
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com
S3_BUCKET=your-bucket-name
S3_ACCESS_KEY=DO00...
S3_SECRET_KEY=...
S3_REGION=nyc3
CDN_URL=https://your-bucket.nyc3.cdn.digitaloceanspaces.com

# Optional
NEXT_PUBLIC_UNSPLASH_ACCESS_KEY=...
```

### GitHub Secrets

Required secrets for GitHub Actions:

| Secret | Description |
|--------|-------------|
| `DIGITALOCEAN_ACCESS_TOKEN` | DigitalOcean API token |
| `REGISTRY_NAME` | Container registry name |
| `APP_ID` | App Platform application ID |
| `APP_URL` | Production URL (https://yourdomain.com) |
| `APP_URL_DIRECT` | DigitalOcean App Platform URL (bypasses Cloudflare for crons) |
| `CRON_SECRET` | Secret for cron job authentication |
| `DATABASE_URL` | Production database connection string |

---

## Architecture Diagram

```
                                    +------------------+
                                    |   Cloudflare     |
                                    |  (DNS + CDN)     |
                                    |     FREE         |
                                    +--------+---------+
                                             |
                                             v
+------------------+              +----------------------+
|  GitHub Actions  |------------->|  DigitalOcean        |
|  (CI/CD + Cron)  |   Deploy     |  App Platform        |
|     FREE         |              |  $5-12/mo            |
+------------------+              +----------+-----------+
                                             |
                    +------------------------+------------------------+
                    |                        |                        |
                    v                        v                        v
         +------------------+     +------------------+     +------------------+
         |  DigitalOcean    |     |  DigitalOcean    |     |     Resend       |
         |  Managed PG      |     |  Spaces (S3)     |     |   (Email)        |
         |  $15/mo          |     |  $5/mo + CDN     |     |   Free-$20/mo    |
         +------------------+     +------------------+     +------------------+
```

---

## Related Documentation

- [Local Development](../local-development.md) - Running locally with Docker
- [Deployment Guide](../deployment.md) - Environment variables and GDPR compliance
- [Cloud Hosting Architecture](../architecture/cloud-hosting.md) - Detailed architecture reference
- [Security Configuration](../security/cloudflare-config.md) - Cloudflare security settings
- [Deployment Checklist](../security/deployment-checklist.md) - Pre-deployment security checks

---

## Need Help?

If you encounter issues during setup:

1. Check the troubleshooting section in each guide
2. Review the [deployment checklist](../security/deployment-checklist.md)
3. Check GitHub Actions logs for CI/CD issues
4. Review App Platform logs in DigitalOcean console
