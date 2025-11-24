# Step 8: App Platform Deployment

This guide walks you through deploying the DibGifts application to DigitalOcean App Platform.

---

## Why App Platform?

- **Managed infrastructure:** No servers to maintain
- **Automatic SSL:** Free certificates included
- **Zero-downtime deployments:** Rolling updates
- **Built-in health checks:** Automatic container restarts
- **Git integration:** Deploy on push
- **Horizontal scaling:** Add instances easily

---

## Deployment Options

### Option A: Deploy from GitHub (Recommended)

App Platform can build directly from your GitHub repository.

### Option B: Deploy from Container Registry

Use pre-built Docker images from your container registry (used by GitHub Actions).

We'll configure **Option A** for the initial setup, then GitHub Actions will handle subsequent deployments using **Option B**.

---

## Create App Platform Application

### 1. Navigate to App Platform

1. Go to [cloud.digitalocean.com/apps](https://cloud.digitalocean.com/apps)
2. Click **Create App**

### 2. Connect GitHub Repository

1. Click **GitHub**
2. If not connected, authorize DigitalOcean to access your GitHub
3. Select your repository: `username/dibgifts`
4. Select branch: `main`
5. Check **Autodeploy** (optional - we'll use GitHub Actions instead)
6. Click **Next**

### 3. Configure Resources

Configure your web service:

| Setting | Value |
|---------|-------|
| **Resource type** | Web Service |
| **Name** | `dibs-gifts` |
| **Source Directory** | `/app` |
| **Build Command** | `npm install && npm run build` |
| **Run Command** | `npm run start -- -p 8080` |
| **HTTP Port** | `8080` |

Click **Edit Plan**:

| Setting | Value |
|---------|-------|
| **Instance Size** | Basic ($5/mo) or Professional-XS ($12/mo) |
| **Containers** | 1 |

Click **Back** then **Next**.

### 4. Configure Environment Variables

Click **Edit** next to your web service and add all required environment variables:

#### Application Settings

| Variable | Value | Secret |
|----------|-------|--------|
| `NODE_ENV` | `production` | No |
| `NEXTAUTH_URL` | `https://yourdomain.com` | No |
| `NEXT_PUBLIC_APP_URL` | `https://yourdomain.com` | No |

#### Database

| Variable | Value | Secret |
|----------|-------|--------|
| `DATABASE_URL` | Pool connection string (port 25061) from Step 4 | Yes |
| `DATABASE_URL_DIRECT` | Direct connection string (port 25060) for migrations | Yes |

#### Authentication & Security

| Variable | Value | Secret |
|----------|-------|--------|
| `NEXTAUTH_SECRET` | Generated in Step 1 | Yes |
| `ENCRYPTION_KEY` | Generated in Step 1 | Yes |
| `CRON_SECRET` | Generated in Step 1 | Yes |

#### Email (Amazon SES)

| Variable | Value | Secret |
|----------|-------|--------|
| `SMTP_HOST` | `email-smtp.us-east-1.amazonaws.com` | No |
| `SMTP_PORT` | `587` | No |
| `SMTP_USER` | Your SMTP username | Yes |
| `SMTP_PASS` | Your SMTP password | Yes |
| `SMTP_FROM` | `DibGifts <noreply@yourdomain.com>` | No |

#### File Storage (Spaces)

| Variable | Value | Secret |
|----------|-------|--------|
| `STORAGE_PROVIDER` | `s3` | No |
| `S3_ENDPOINT` | `https://nyc3.digitaloceanspaces.com` | No |
| `S3_BUCKET` | `dibgifts-uploads` | No |
| `S3_ACCESS_KEY` | Your Spaces access key | Yes |
| `S3_SECRET_KEY` | Your Spaces secret key | Yes |
| `S3_REGION` | `nyc3` | No |
| `CDN_URL` | `https://dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com` | No |

#### Optional

| Variable | Value | Secret |
|----------|-------|--------|
| `NEXT_PUBLIC_UNSPLASH_ACCESS_KEY` | Your Unsplash key | No |

Click **Save**.

### 5. Configure Health Checks

Edit the web service and configure health checks:

| Setting | Value |
|---------|-------|
| **HTTP Path** | `/api/health` |
| **Port** | `8080` |
| **Initial Delay** | 30 seconds |
| **Period** | 10 seconds |
| **Timeout** | 5 seconds |
| **Success Threshold** | 1 |
| **Failure Threshold** | 5 |

### 6. Configure App Info

| Setting | Value |
|---------|-------|
| **App Name** | `dibgifts` |
| **Region** | Same as database (e.g., New York) |
| **Project** | Default or your project |

### 7. Review and Create

1. Review all settings
2. Click **Create Resources**
3. Wait for the build and deployment (5-10 minutes)

---

## Get Application Details

After deployment, note these important values:

### 1. App URL

Your app is available at:
```
https://dibgifts-xxxxx.ondigitalocean.app
```

### 2. App ID

Get the App ID for GitHub Actions:

```bash
# Using doctl
doctl apps list

# Output:
# ID                                      Spec Name    Default Ingress    ...
# 12345678-1234-1234-1234-123456789abc    dibgifts     dibgifts-xxxxx...
```

The App ID is the first column (UUID format).

---

## Add GitHub Secrets

Add these to your GitHub repository:

1. Go to **Settings** > **Secrets and variables** > **Actions**
2. Add:

| Secret | Value |
|--------|-------|
| `APP_ID` | Your App Platform app ID |
| `APP_URL` | `https://yourdomain.com` |
| `CRON_SECRET` | Your cron secret (same as environment variable) |

---

## Configure Custom Domain

### 1. Add Domain in App Platform

1. Go to your app in App Platform
2. Click **Settings** tab
3. Under **Domains**, click **Edit**
4. Click **Add Domain**
5. Enter: `yourdomain.com`
6. Click **Add Domain**
7. Repeat for `www.yourdomain.com`

### 2. Update DNS in Cloudflare

Get the CNAME target from App Platform and update Cloudflare:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| CNAME | @ | dibgifts-xxxxx.ondigitalocean.app | Proxied |
| CNAME | www | dibgifts-xxxxx.ondigitalocean.app | Proxied |

### 3. Verify Domain

Wait for SSL certificate provisioning (automatic, takes a few minutes).

---

## Run Database Migrations

### Understanding Connection Types

DigitalOcean Managed PostgreSQL provides two connection types:

| Port | Type | Use Case |
|------|------|----------|
| **25060** | Direct | Migrations (required - poolers don't support `ensureDatabase`) |
| **25061** | Pool | Runtime app connections (better connection management) |

**Important:** Migrations must use the direct connection (port 25060), not the pool.

### Environment Variables Required

Add both connection strings to your app:

| Variable | Value | Use |
|----------|-------|-----|
| `DATABASE_URL` | Pool URL (port 25061) | Runtime |
| `DATABASE_URL_DIRECT` | Direct URL (port 25060) | Migrations |

**Example:**
```bash
# Pool connection for app runtime
DATABASE_URL="postgresql://doadmin:PASS@host:25061/dibgifts-pool?sslmode=require"

# Direct connection for migrations
DATABASE_URL_DIRECT="postgresql://doadmin:PASS@host:25060/dibgifts?sslmode=require"
```

### Option 1: Build Command (Recommended)

Run migrations as part of the build process:

1. Go to app **Settings** > **Components** > Edit your web service
2. Update **Build Command** to:

```bash
npm install && npm run migration:up:direct && npm run build
```

This runs migrations before each deployment using the direct connection.

### Option 2: Pre-Deploy Job

Add a dedicated migration job in your App Spec:

```yaml
jobs:
  - name: migrate
    kind: PRE_DEPLOY
    github:
      repo: your-org/wishlist
      branch: main
    source_dir: app
    build_command: npm install
    run_command: npm run migration:up:direct
    envs:
      - key: DATABASE_URL_DIRECT
        scope: RUN_TIME
        value: ${your-direct-connection-string}
```

### Option 3: Via Console (Manual/First Deploy)

1. In App Platform, click **Console** tab
2. Select your web component
3. Run:

```bash
DATABASE_URL=$DATABASE_URL_DIRECT npm run migration:up
```

Or if `DATABASE_URL_DIRECT` is set:

```bash
npm run migration:up:direct
```

### Option 4: Via doctl

```bash
# Open console connection
doctl apps console YOUR_APP_ID web

# Then run migrations with direct connection
DATABASE_URL=$DATABASE_URL_DIRECT npm run migration:up
```

---

## Verify Deployment

### 1. Check App Status

```bash
doctl apps list-deployments YOUR_APP_ID

# Or view in console
```

### 2. Check Logs

```bash
# View runtime logs
doctl apps logs YOUR_APP_ID --type run

# View build logs
doctl apps logs YOUR_APP_ID --type build
```

### 3. Test Health Endpoint

```bash
curl https://yourdomain.com/api/health
# Should return: {"status":"ok","timestamp":"..."}
```

### 4. Test Application

1. Visit `https://yourdomain.com`
2. Try creating an account
3. Verify email is sent
4. Test core functionality

---

## Scale Your Application

### Vertical Scaling (Upgrade Instance)

1. Go to app > **Settings**
2. Click **Edit** on your web service
3. Select larger instance size
4. Save

### Horizontal Scaling (Add Instances)

1. Go to app > **Settings**
2. Click **Edit** on your web service
3. Increase **Containers** count
4. Save

**Note:** For horizontal scaling, ensure your app is stateless (sessions in database, not memory).

---

## View Metrics

In App Platform:

1. Click **Insights** tab
2. View:
   - CPU usage
   - Memory usage
   - Bandwidth
   - Request count
   - Response times

---

## Managing Deployments

### Rollback

```bash
# List deployments
doctl apps list-deployments YOUR_APP_ID

# Rollback to previous deployment
doctl apps create-deployment YOUR_APP_ID --deployment-id PREVIOUS_DEPLOYMENT_ID
```

### Force Redeploy

```bash
# Trigger new deployment
doctl apps create-deployment YOUR_APP_ID
```

### Via Console

1. Go to app > **Activity** tab
2. Find previous deployment
3. Click **...** > **Rollback to this deployment**

---

## App Spec Reference

Your app configuration can be exported/imported as YAML:

```bash
# Export current spec
doctl apps spec get YOUR_APP_ID > app-spec.yaml

# Update from spec
doctl apps update YOUR_APP_ID --spec app-spec.yaml
```

### Example App Spec

```yaml
name: dibgifts
region: nyc
features:
  - buildpack-stack=ubuntu-22
services:
  - name: dibs-gifts
    environment_slug: node-js
    github:
      repo: yourusername/dibgifts
      branch: main
      deploy_on_push: true
    source_dir: /app
    build_command: npm install && npm run build
    run_command: npm run start -- -p 8080
    instance_count: 1
    instance_size_slug: apps-s-1vcpu-0.5gb
    http_port: 8080
    health_check:
      http_path: /api/health
      port: 8080
      initial_delay_seconds: 30
      period_seconds: 10
      timeout_seconds: 5
      success_threshold: 1
      failure_threshold: 5
    envs:
      - key: NODE_ENV
        scope: RUN_AND_BUILD_TIME
        value: production
      - key: DATABASE_URL
        scope: RUN_AND_BUILD_TIME
        type: SECRET
        value: "postgresql://..."
      # ... more environment variables
```

---

## Troubleshooting

### "failed to launch: determine start command"

This error means App Platform doesn't know how to start your app:

- Ensure `run_command` is set in your app spec (e.g., `npm run start -- -p 8080`)
- Ensure `build_command` is set (e.g., `npm install && npm run build`)
- Verify your `package.json` has a `start` script

### "Build failed"

- Check build logs: `doctl apps logs YOUR_APP_ID --type build`
- Ensure all dependencies are in package.json
- Verify `source_dir` points to the correct directory containing `package.json`

### "Container keeps restarting"

- Check runtime logs: `doctl apps logs YOUR_APP_ID --type run`
- Verify all environment variables are set
- Check health check endpoint returns 200

### "Database connection failed"

- Verify DATABASE_URL is correct
- Check database is in same region
- Ensure trusted sources allow App Platform

### "502 Bad Gateway"

- App is still starting (wait a moment)
- Check runtime logs for crashes
- Verify health check path is correct

### "SSL certificate error"

- Wait for certificate provisioning (automatic)
- Verify domain DNS points to App Platform
- Check Cloudflare SSL mode is "Full (strict)"

### "Out of memory"

- Upgrade to larger instance size
- Optimize application memory usage
- Check for memory leaks

---

## Checklist

- [ ] App created in App Platform
- [ ] All environment variables configured
- [ ] Health check configured
- [ ] Initial deployment successful
- [ ] App ID noted
- [ ] GitHub secrets added:
  - [ ] `APP_ID`
  - [ ] `APP_URL`
  - [ ] `CRON_SECRET`
- [ ] Custom domain added
- [ ] DNS records updated in Cloudflare
- [ ] SSL certificate active
- [ ] Database migrations run
- [ ] Health endpoint responding
- [ ] Application accessible at custom domain

---

## Next Step

[Step 9: GitHub Actions Setup](09-github-actions.md)
