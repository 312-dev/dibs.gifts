# Step 9: GitHub Actions Setup

This guide walks you through configuring GitHub Actions for CI/CD and scheduled jobs.

---

## Overview

The project uses two GitHub Actions workflows:

1. **deploy.yml** - CI/CD pipeline for building and deploying
2. **cron.yml** - Scheduled jobs (account cleanup, etc.)

---

## Required Secrets Summary

Before proceeding, ensure all these secrets are configured in GitHub:

| Secret | Description | Added In |
|--------|-------------|----------|
| `DIGITALOCEAN_ACCESS_TOKEN` | DigitalOcean API token | Step 3 |
| `REGISTRY_NAME` | Container registry name | Step 3 |
| `DATABASE_URL` | Production database connection | Step 4 |
| `APP_ID` | App Platform application ID | Step 8 |
| `APP_URL` | Production URL | Step 8 |
| `APP_URL_DIRECT` | DigitalOcean App Platform URL (bypasses Cloudflare) | Step 8 |
| `CRON_SECRET` | Cron job authentication | Step 8 |

### Verify Secrets

1. Go to your repository on GitHub
2. Click **Settings** > **Secrets and variables** > **Actions**
3. Verify all secrets are listed

---

## Deploy Workflow

The deploy workflow runs on every push to `main` branch.

### Workflow File

Located at `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches:
      - main
  workflow_dispatch:
    inputs:
      skip_tests:
        description: 'Skip tests and validation'
        required: false
        default: 'false'
        type: boolean

env:
  REGISTRY: registry.digitalocean.com
  IMAGE_NAME: ${{ secrets.REGISTRY_NAME }}/dibgifts

jobs:
  validate:
    name: Validate
    runs-on: ubuntu-latest
    if: ${{ github.event.inputs.skip_tests != 'true' }}
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: app/package-lock.json

      - name: Install dependencies
        working-directory: app
        run: npm ci

      - name: Run linter
        working-directory: app
        run: npm run lint

      - name: Run type check
        working-directory: app
        run: npm run typecheck

  build-and-push:
    name: Build and Push Docker Image
    runs-on: ubuntu-latest
    needs: [validate]
    if: always() && (needs.validate.result == 'success' || needs.validate.result == 'skipped')
    outputs:
      image_tag: ${{ steps.meta.outputs.tags }}
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Install doctl
        uses: digitalocean/action-doctl@v2
        with:
          token: ${{ secrets.DIGITALOCEAN_ACCESS_TOKEN }}

      - name: Log in to Container Registry
        run: doctl registry login --expiry-seconds 1200

      - name: Extract metadata for Docker
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=sha,prefix=
            type=raw,value=latest

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: ./app
          file: ./app/Dockerfile
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    name: Deploy to App Platform
    runs-on: ubuntu-latest
    needs: [build-and-push]
    steps:
      - name: Install doctl
        uses: digitalocean/action-doctl@v2
        with:
          token: ${{ secrets.DIGITALOCEAN_ACCESS_TOKEN }}

      - name: Deploy to App Platform
        run: doctl apps create-deployment ${{ secrets.APP_ID }} --wait

  migrate:
    name: Run Database Migrations
    runs-on: ubuntu-latest
    needs: [deploy]
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: app/package-lock.json

      - name: Install dependencies
        working-directory: app
        run: npm ci

      - name: Run migrations
        working-directory: app
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
        run: npm run migration:up
```

### Workflow Steps

1. **Validate** - Runs linting and type checking
2. **Build and Push** - Builds Docker image, pushes to registry
3. **Deploy** - Triggers App Platform deployment
4. **Migrate** - Runs database migrations

---

## Cron Workflow

The cron workflow handles scheduled tasks. All jobs run daily at 2 AM UTC.

### Scheduled Jobs

| Job | Endpoint | Purpose |
|-----|----------|---------|
| `cleanup-deleted-accounts` | `/api/cron/cleanup-deleted-accounts` | Permanently delete accounts after 7-day grace period |
| `cleanup-birthday-wishlists` | `/api/cron/cleanup-birthday-wishlists` | Clean up birthday wishlists 7 days after birthday |
| `cleanup-rate-limits` | `/api/cron/cleanup-rate-limits` | Remove expired rate limit records |
| `send-event-reminders` | `/api/cron/send-event-reminders` | Send 7-day and 1-day event notifications |

### Workflow File

Located at `.github/workflows/cron.yml`. Each job follows the same pattern:

```yaml
name: Scheduled Jobs

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM UTC
  workflow_dispatch:
    inputs:
      job:
        description: 'Job to run'
        required: true
        default: 'cleanup-deleted-accounts'
        type: choice
        options:
          - cleanup-deleted-accounts
          - cleanup-birthday-wishlists
          - cleanup-rate-limits
          - send-event-reminders
          - all

jobs:
  cleanup-deleted-accounts:
    name: Cleanup Deleted Accounts
    runs-on: ubuntu-latest
    if: ${{ github.event_name == 'schedule' || github.event.inputs.job == 'cleanup-deleted-accounts' || github.event.inputs.job == 'all' }}
    steps:
      - name: Trigger cleanup endpoint
        run: |
          response=$(curl -s -w "\n%{http_code}" -X POST "${{ secrets.APP_URL }}/api/cron/cleanup-deleted-accounts" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}" \
            -H "Content-Type: application/json")

          http_code=$(echo "$response" | tail -n1)
          body=$(echo "$response" | sed '$d')

          echo "Response: $body"
          echo "HTTP Status: $http_code"

          if [ "$http_code" -ne 200 ]; then
            echo "Cleanup endpoint returned non-200 status"
            exit 1
          fi

      - name: Log completion
        run: echo "Account cleanup job completed at $(date -u)"

  # Additional jobs follow the same pattern:
  # - cleanup-birthday-wishlists
  # - cleanup-rate-limits
  # - send-event-reminders
```

---

## Test the Workflows

### Test Deploy Workflow

#### Option 1: Push to Main

```bash
git add .
git commit -m "Test deployment"
git push origin main
```

#### Option 2: Manual Trigger

1. Go to **Actions** tab in GitHub
2. Select **Deploy to Production**
3. Click **Run workflow**
4. Choose branch and options
5. Click **Run workflow**

### Test Cron Workflow

1. Go to **Actions** tab
2. Select **Scheduled Jobs**
3. Click **Run workflow**
4. Select job to run
5. Click **Run workflow**

---

## Monitor Workflow Runs

### View Workflow Status

1. Go to **Actions** tab in GitHub
2. See list of workflow runs
3. Click on a run to see details

### View Logs

1. Click on a workflow run
2. Click on a job (e.g., "Build and Push")
3. Expand steps to see logs

### Set Up Notifications

#### Email Notifications

1. Go to **Settings** > **Notifications**
2. Configure email preferences for workflow runs

#### Slack Notifications (Optional)

Add to your workflow:

```yaml
- name: Notify Slack
  if: failure()
  uses: slackapi/slack-github-action@v1
  with:
    channel-id: 'your-channel-id'
    slack-message: 'Deploy failed! ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}'
  env:
    SLACK_BOT_TOKEN: ${{ secrets.SLACK_BOT_TOKEN }}
```

---

## Troubleshooting

### "Resource not accessible by integration"

- Ensure GitHub Actions has write permissions
- Go to **Settings** > **Actions** > **General**
- Under "Workflow permissions", select "Read and write permissions"

### "doctl: command not found"

- Ensure `digitalocean/action-doctl@v2` step is present
- Check `DIGITALOCEAN_ACCESS_TOKEN` secret is set

### "Failed to push to registry"

- Check `REGISTRY_NAME` secret is correct
- Verify DigitalOcean token has registry access
- Check container registry exists

### "Deployment failed"

- Check App Platform logs in DigitalOcean console
- Verify `APP_ID` secret is correct
- Ensure app exists and is not paused

### "Migration failed"

- Check `DATABASE_URL` secret is correct
- Verify database allows connections from GitHub Actions IPs
- Check migration logs for specific errors

### "Cron job failed"

- Verify `APP_URL` and `CRON_SECRET` are correct
- Check the cron endpoint exists and works
- View application logs in App Platform

---

## Workflow Permissions

Ensure your repository has the correct permissions:

1. Go to **Settings** > **Actions** > **General**
2. Under "Workflow permissions":
   - Select "Read and write permissions"
   - Check "Allow GitHub Actions to create and approve pull requests" (if needed)
3. Click **Save**

---

## Branch Protection with Required Checks

To require workflows to pass before merging:

1. Go to **Settings** > **Branches**
2. Click **Add branch protection rule**
3. Branch name pattern: `main`
4. Check "Require status checks to pass before merging"
5. Search and add: "Validate"
6. Check "Require branches to be up to date before merging"
7. Click **Create**

---

## Adding New Scheduled Jobs

To add a new scheduled job:

1. Create the API endpoint at `app/app/api/cron/your-job-name/route.ts`
2. Edit `.github/workflows/cron.yml`:
   - Add the new option to `workflow_dispatch.inputs.job.options`
   - Add a new job following the existing pattern
3. Commit and push

---

## Cron Schedule Reference

GitHub Actions cron uses UTC timezone:

| Schedule | Cron Expression |
|----------|-----------------|
| Every day at 2 AM UTC | `0 2 * * *` |
| Every hour | `0 * * * *` |
| Every Monday at 9 AM UTC | `0 9 * * 1` |
| Every 6 hours | `0 */6 * * *` |
| First of month at midnight | `0 0 1 * *` |

**Note:** GitHub Actions cron has a minimum interval of 5 minutes and may have slight delays.

---

## Checklist

- [ ] All secrets configured in GitHub:
  - [ ] `DIGITALOCEAN_ACCESS_TOKEN`
  - [ ] `REGISTRY_NAME`
  - [ ] `DATABASE_URL`
  - [ ] `APP_ID`
  - [ ] `APP_URL`
  - [ ] `APP_URL_DIRECT`
  - [ ] `CRON_SECRET`
- [ ] Deploy workflow file exists (`.github/workflows/deploy.yml`)
- [ ] Cron workflow file exists (`.github/workflows/cron.yml`)
- [ ] Workflow permissions set to read/write
- [ ] Test deployment successful
- [ ] Test cron job successful
- [ ] Branch protection configured (optional)

---

## Next Step

[Step 10: Final Verification](10-final-verification.md)
