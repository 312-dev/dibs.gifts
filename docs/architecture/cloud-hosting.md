# Cloud Hosting Architecture

This document provides a comprehensive architecture for deploying the Adams Family Wishlist application to the cloud with the most cost-effective and stable solution.

## Architecture Overview

```
                                    ┌─────────────────┐
                                    │   Cloudflare    │
                                    │  (DNS + CDN)    │
                                    │     FREE        │
                                    └────────┬────────┘
                                             │
                                             ▼
┌─────────────────┐              ┌─────────────────────┐
│  GitHub Actions │──────────────│  DigitalOcean       │
│  (CI/CD + Cron) │   Deploy     │  App Platform       │
│     FREE        │              │  $5-12/mo           │
└─────────────────┘              └──────────┬──────────┘
                                            │
                    ┌───────────────────────┼───────────────────────┐
                    │                       │                       │
                    ▼                       ▼                       ▼
         ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
         │  DigitalOcean   │     │  DigitalOcean   │     │   Amazon SES    │
         │  Managed PG     │     │  Spaces (S3)    │     │   (Email)       │
         │  $15/mo         │     │  $5/mo + CDN    │     │   ~$1-5/mo      │
         └─────────────────┘     └─────────────────┘     └─────────────────┘
```

## Monthly Cost Breakdown

| Service | Purpose | Cost | Notes |
|---------|---------|------|-------|
| DigitalOcean App Platform | Compute (Next.js) | $5-12 | Basic: $5, Professional: $12 |
| DigitalOcean Managed PostgreSQL | Database | $15 | 1GB RAM, 10GB storage, daily backups |
| DigitalOcean Spaces | File Storage (avatars, banners) | $5 | 250GB storage, 1TB transfer, CDN included |
| DigitalOcean Container Registry | Docker images | $5 | Optional if using App Platform from source |
| Amazon SES | Transactional Email | $1-5 | $0.10/1000 emails after free tier |
| Cloudflare | DNS, CDN, DDoS protection | $0 | Free tier is sufficient |
| GitHub Actions | CI/CD, Cron jobs | $0 | Free for public/private repos |
| **Total** | | **$26-42/mo** | |

### Alternative: Ultra-Budget Option (~$21/mo)

| Service | Cost | Trade-off |
|---------|------|-----------|
| DigitalOcean Droplet (1GB) | $6 | Manual Docker management |
| DigitalOcean Managed PostgreSQL | $15 | Same |
| Local file storage on Droplet | $0 | No CDN, no redundancy |
| Resend.com | $0 | 3,000 emails/mo free tier |

---

## 1. Compute: DigitalOcean App Platform

### Why App Platform?

- Native support for Next.js and Docker
- Automatic SSL certificates
- Zero-downtime deployments
- Built-in health checks
- Horizontal scaling available
- Git-based deployments

### Configuration

Create `app.yaml` in your repository root (for App Spec deployments):

```yaml
# app.yaml - DigitalOcean App Platform Spec
name: wishlist
region: nyc
services:
  - name: web
    github:
      repo: your-username/wishlist
      branch: main
      deploy_on_push: true
    source_dir: /app
    dockerfile_path: Dockerfile
    instance_count: 1
    instance_size_slug: basic-xxs  # $5/mo - 512MB RAM
    http_port: 3000
    health_check:
      http_path: /api/health
      initial_delay_seconds: 30
      period_seconds: 10
    envs:
      - key: NODE_ENV
        value: production
      - key: NEXTAUTH_URL
        value: ${APP_URL}
      - key: NEXT_PUBLIC_APP_URL
        value: ${APP_URL}
      - key: DATABASE_URL
        type: SECRET
        value: ${wishlist-db.DATABASE_URL}
      - key: NEXTAUTH_SECRET
        type: SECRET
      - key: ENCRYPTION_KEY
        type: SECRET
      - key: CRON_SECRET
        type: SECRET
      - key: SMTP_HOST
        type: SECRET
      - key: SMTP_PORT
        value: "587"
      - key: SMTP_USER
        type: SECRET
      - key: SMTP_PASS
        type: SECRET
      - key: SMTP_FROM
        value: "Wishlist <noreply@yourdomain.com>"
      - key: STORAGE_PROVIDER
        value: s3
      - key: S3_ENDPOINT
        value: https://nyc3.digitaloceanspaces.com
      - key: S3_BUCKET
        type: SECRET
      - key: S3_ACCESS_KEY
        type: SECRET
      - key: S3_SECRET_KEY
        type: SECRET
      - key: S3_REGION
        value: nyc3
      - key: CDN_URL
        value: https://your-space.nyc3.cdn.digitaloceanspaces.com

databases:
  - name: wishlist-db
    engine: PG
    production: true
    version: "16"
```

### Instance Sizing

| Size | RAM | vCPU | Cost | Use Case |
|------|-----|------|------|----------|
| basic-xxs | 512MB | Shared | $5/mo | Development, low traffic |
| basic-xs | 1GB | Shared | $10/mo | Low-medium traffic |
| basic-s | 2GB | 1 | $20/mo | Medium traffic |
| professional-xs | 1GB | 1 | $12/mo | Production minimum |

**Recommendation**: Start with `basic-xxs` ($5/mo) and upgrade if you see memory pressure.

---

## 2. Database: DigitalOcean Managed PostgreSQL

### Why Managed PostgreSQL?

- Automatic daily backups (7-day retention)
- Automatic failover (on higher tiers)
- Point-in-time recovery
- Connection pooling built-in
- Automatic security updates

### Configuration

1. Create a managed database cluster via DigitalOcean console
2. Select PostgreSQL 16
3. Choose the Basic plan ($15/mo): 1 vCPU, 1GB RAM, 10GB SSD
4. Same region as your App Platform service (e.g., `nyc3`)

### Connection Settings

```bash
# The connection string will look like:
DATABASE_URL="postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25060/wishlist?sslmode=require"
```

### Connection Pooling

DigitalOcean provides a connection pool URL automatically. Use it for production:

```bash
# Connection pool URL (recommended for serverless/App Platform)
DATABASE_URL="postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25061/wishlist?sslmode=require"
#                                                                                                            ^^^^^ Port 25061 = pooled
```

### Migrations

Run migrations as part of the deployment process (see GitHub Actions workflow below).

---

## 3. File Storage: DigitalOcean Spaces (S3-Compatible)

### Why Spaces?

- S3-compatible API (use `@aws-sdk/client-s3`)
- Built-in CDN (no extra cost)
- $5/mo flat rate for 250GB + 1TB transfer
- No code refactoring needed - just add an S3 adapter

### Setup

1. Create a Space in the DigitalOcean console
2. Name it (e.g., `wishlist-uploads`)
3. Choose same region as App Platform
4. Enable CDN
5. Generate Spaces access keys (Settings > API > Spaces Keys)

### Environment Variables

```bash
STORAGE_PROVIDER=s3
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com
S3_BUCKET=wishlist-uploads
S3_ACCESS_KEY=DO00xxxxxxxxxxxxx
S3_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
S3_REGION=nyc3
CDN_URL=https://wishlist-uploads.nyc3.cdn.digitaloceanspaces.com
```

### Directory Structure in Spaces

```
wishlist-uploads/
├── avatars/
├── banners/
├── items/
└── temp/
```

### Implementation

See [app/lib/storage/s3.ts](../../app/lib/storage/s3.ts) for the S3 storage adapter.
The storage provider is selected via the `STORAGE_PROVIDER` environment variable.

---

## 4. Email: Amazon SES

### Why Amazon SES?

- Extremely cost-effective: $0.10 per 1,000 emails
- First 62,000 emails/month free if sending from EC2 (or ~3,000 from Lambda)
- High deliverability with proper authentication
- Easy domain verification
- Industry standard for transactional email

### Alternative: Resend.com

If you prefer simplicity over cost:
- Free tier: 3,000 emails/month
- $20/month for 50,000 emails
- Better developer experience
- No AWS account needed

### SES Setup

1. **Create AWS Account** (if you don't have one)

2. **Verify Your Domain**
   ```bash
   aws ses verify-domain-identity --domain yourdomain.com
   ```

3. **Add DNS Records**
   - TXT record for domain verification
   - DKIM records (3 CNAME records)
   - SPF record: `v=spf1 include:amazonses.com ~all`
   - DMARC record: `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com`

4. **Request Production Access**
   - By default, SES is in sandbox mode (can only send to verified emails)
   - Request production access via AWS console
   - Usually approved within 24 hours

5. **Create SMTP Credentials**
   - Go to SES > SMTP Settings > Create SMTP credentials
   - Save the username and password

### Environment Variables

```bash
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=AKIAXXXXXXXXXXXXXXXX
SMTP_PASS=BxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxG
SMTP_FROM="Wishlist <noreply@yourdomain.com>"
```

### DNS Records (Example for yourdomain.com)

| Type | Name | Value |
|------|------|-------|
| TXT | `_amazonses.yourdomain.com` | (verification token from AWS) |
| CNAME | `xxxx._domainkey.yourdomain.com` | `xxxx.dkim.amazonses.com` |
| CNAME | `yyyy._domainkey.yourdomain.com` | `yyyy.dkim.amazonses.com` |
| CNAME | `zzzz._domainkey.yourdomain.com` | `zzzz.dkim.amazonses.com` |
| TXT | `yourdomain.com` | `v=spf1 include:amazonses.com ~all` |
| TXT | `_dmarc.yourdomain.com` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com` |

---

## 5. DNS & CDN: Cloudflare

### Why Cloudflare?

- Free tier includes everything you need
- DDoS protection
- Edge caching
- SSL/TLS (flexible or full strict)
- DNS propagation in seconds
- Web Application Firewall (WAF)

### Setup

1. **Add Site to Cloudflare**
   - Sign up at cloudflare.com
   - Add your domain
   - Update nameservers at your registrar

2. **DNS Configuration**
   ```
   Type    Name    Content                           Proxy
   A       @       <App Platform IP>                 Proxied (orange cloud)
   CNAME   www     your-app.ondigitalocean.app       Proxied (orange cloud)
   ```

3. **SSL/TLS Settings**
   - Mode: Full (strict) - since App Platform has valid cert
   - Always Use HTTPS: ON
   - Automatic HTTPS Rewrites: ON

4. **Security Settings**
   - Security Level: Medium
   - Challenge Passage: 30 minutes
   - Browser Integrity Check: ON

5. **Performance Settings**
   - Auto Minify: ON (JS, CSS, HTML)
   - Brotli: ON

See [docs/security/cloudflare-config.md](../security/cloudflare-config.md) for detailed configuration.

---

## 6. CI/CD: GitHub Actions

### Deployment Workflow

See [.github/workflows/deploy.yml](../../.github/workflows/deploy.yml) for the full workflow.

Key features:
- Runs on push to `main` branch
- Runs linting and type checking
- Builds Docker image
- Pushes to DigitalOcean Container Registry
- Deploys to App Platform
- Runs database migrations

### Cron Workflow

See [.github/workflows/cron.yml](../../.github/workflows/cron.yml) for scheduled job triggers.

Triggers:
- Account cleanup: Daily at 2 AM UTC
- Manual trigger available via `workflow_dispatch`

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `DIGITALOCEAN_ACCESS_TOKEN` | DigitalOcean API token |
| `REGISTRY_NAME` | Container registry name (e.g., `wishlist`) |
| `APP_ID` | App Platform app ID |
| `APP_URL` | Production URL (e.g., `https://yourdomain.com`) |
| `CRON_SECRET` | Secret for authenticating cron requests |

---

## 7. Production Dockerfile

See [app/Dockerfile](../../app/Dockerfile) for the production Docker configuration.

Key features:
- Multi-stage build for small image size
- Node.js 20 Alpine base
- Standalone Next.js output
- Non-root user for security
- Health check endpoint

---

## 8. Environment Variables Reference

### Required (Production)

```bash
# Application
NODE_ENV=production
NEXTAUTH_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://user:pass@host:port/db?sslmode=require

# Authentication
NEXTAUTH_SECRET=<openssl rand -base64 32>
ENCRYPTION_KEY=<openssl rand -base64 24 | head -c 32>

# Cron
CRON_SECRET=<openssl rand -base64 32>

# Email (Amazon SES)
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=AKIA...
SMTP_PASS=...
SMTP_FROM="Wishlist <noreply@yourdomain.com>"

# File Storage (DigitalOcean Spaces)
STORAGE_PROVIDER=s3
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com
S3_BUCKET=wishlist-uploads
S3_ACCESS_KEY=DO00...
S3_SECRET_KEY=...
S3_REGION=nyc3
CDN_URL=https://wishlist-uploads.nyc3.cdn.digitaloceanspaces.com
```

### Optional

```bash
# Unsplash API (for banner image search)
NEXT_PUBLIC_UNSPLASH_ACCESS_KEY=...

# Custom port (default: 3000)
PORT=3000

# Max file upload size (default: 5MB)
MAX_FILE_SIZE=5242880
```

---

## 9. Deployment Checklist

### Initial Setup

- [ ] Create DigitalOcean account
- [ ] Create Managed PostgreSQL cluster
- [ ] Create Spaces bucket with CDN enabled
- [ ] Create Container Registry (optional if using source deploy)
- [ ] Set up AWS account and SES
- [ ] Verify domain in SES
- [ ] Add domain to Cloudflare
- [ ] Generate all required secrets

### GitHub Setup

- [ ] Add all secrets to GitHub repository settings
- [ ] Create `.github/workflows/deploy.yml`
- [ ] Create `.github/workflows/cron.yml`
- [ ] Create `app/Dockerfile`

### First Deployment

- [ ] Push to main branch
- [ ] Verify GitHub Actions workflow completes
- [ ] Check App Platform logs for startup errors
- [ ] Run initial database migration
- [ ] Test user registration flow
- [ ] Test email sending
- [ ] Test file uploads
- [ ] Update DNS to point to App Platform

### Post-Deployment

- [ ] Enable Cloudflare proxy (orange cloud)
- [ ] Test all critical flows
- [ ] Set up uptime monitoring
- [ ] Configure Cloudflare security settings

---

## 10. Scaling Considerations

### When to Scale

| Symptom | Solution |
|---------|----------|
| Memory pressure (OOM kills) | Upgrade instance size |
| Slow response times | Add more instances (horizontal) |
| Database connection limits | Use connection pooling URL |
| Slow image loading | CDN is already included |
| Email throttling | Stay under SES limits or upgrade |

### Horizontal Scaling

App Platform supports horizontal scaling. Update `instance_count` in app spec:

```yaml
services:
  - name: web
    instance_count: 2  # or more
```

### Database Scaling

- Upgrade to larger instance for more connections/memory
- Enable read replicas for read-heavy workloads
- Consider connection pooling if hitting limits

---

## 11. Backup Strategy

### Database

- **Automatic**: Daily backups by DigitalOcean (7-day retention)
- **Manual**: Use `pg_dump` for on-demand backups

```bash
# Manual backup via DigitalOcean CLI
doctl databases backups list <database-id>

# Restore from backup
doctl databases backups restore <database-id> <backup-id>
```

### File Storage (Spaces)

- **Versioning**: Enable versioning in Spaces settings
- **Cross-region**: Consider replicating to another region
- **Local backup**: Sync periodically with `rclone` or `s3cmd`

```bash
# Sync Spaces to local backup
s3cmd sync s3://wishlist-uploads ./backups/
```

---

## 12. Monitoring

### Built-in Monitoring

- **App Platform**: CPU, memory, bandwidth graphs in console
- **Managed Database**: Connections, CPU, memory, storage
- **Spaces**: Storage usage, bandwidth

### Recommended Additions

- **Uptime**: UptimeRobot (free tier: 50 monitors)
- **Error Tracking**: Sentry (free tier: 5K errors/month)
- **Logs**: App Platform includes log streaming

### Health Check Endpoint

Create `/api/health` for monitoring:

```typescript
// app/app/api/health/route.ts
export async function GET() {
  return Response.json({ status: 'ok', timestamp: new Date().toISOString() });
}
```

---

## 13. Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| Build fails | Check Node.js version, run `npm run build` locally |
| Database connection refused | Verify connection string, check IP allowlist |
| Emails not sending | Verify SES is out of sandbox, check credentials |
| Images not loading | Check Spaces permissions, verify CDN URL |
| 502 Bad Gateway | Check app logs, increase instance size |

### Logs

```bash
# View App Platform logs via CLI
doctl apps logs <app-id> --type=run

# View database logs
doctl databases logs <database-id>
```

### Useful Commands

```bash
# Install DigitalOcean CLI
brew install doctl

# Authenticate
doctl auth init

# List apps
doctl apps list

# Get app details
doctl apps get <app-id>

# View deployments
doctl apps list-deployments <app-id>
```
