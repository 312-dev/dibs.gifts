# Step 2: GitHub Repository Setup

This guide walks you through setting up the GitHub repository for your DibGifts application.

---

## Option A: Fork the Repository (Recommended)

If the original repository is public, fork it to maintain a connection for future updates.

### 1. Fork the Repository

1. Navigate to the original repository on GitHub
2. Click the **Fork** button in the top-right corner
3. Select your GitHub account as the destination
4. Wait for the fork to complete

### 2. Clone Your Fork

```bash
# Clone your forked repository
git clone https://github.com/YOUR_USERNAME/dibgifts.git
cd dibgifts

# Add the original repo as upstream (for future updates)
git remote add upstream https://github.com/ORIGINAL_OWNER/dibgifts.git
```

### 3. Verify Remote Configuration

```bash
git remote -v
# Should show:
# origin    https://github.com/YOUR_USERNAME/dibgifts.git (fetch)
# origin    https://github.com/YOUR_USERNAME/dibgifts.git (push)
# upstream  https://github.com/ORIGINAL_OWNER/dibgifts.git (fetch)
# upstream  https://github.com/ORIGINAL_OWNER/dibgifts.git (push)
```

---

## Option B: Create a New Repository

If you have the source code locally or want to start fresh:

### 1. Create Repository on GitHub

1. Go to [github.com/new](https://github.com/new)
2. Enter repository details:
   - **Repository name:** `dibgifts`
   - **Description:** Family gift wishlist and coordination application
   - **Visibility:** Private (recommended for production apps)
3. Click **Create repository**

### 2. Push Existing Code

```bash
# Navigate to your local project
cd dibgifts

# Initialize git if not already done
git init

# Add the remote
git remote add origin https://github.com/YOUR_USERNAME/dibgifts.git

# Add all files and commit
git add .
git commit -m "Initial commit"

# Push to GitHub
git branch -M main
git push -u origin main
```

---

## Configure Branch Protection (Recommended)

Protect your main branch to prevent accidental changes:

### 1. Navigate to Branch Protection Settings

1. Go to your repository on GitHub
2. Click **Settings** > **Branches**
3. Click **Add branch protection rule**

### 2. Configure Protection Rules

| Setting | Value |
|---------|-------|
| Branch name pattern | `main` |
| Require a pull request before merging | Yes |
| Require status checks to pass before merging | Yes |
| Require branches to be up to date before merging | Yes |

### 3. Save the Rule

Click **Create** to save the protection rule.

---

## Repository Structure

Verify your repository has this structure:

```
dibgifts/
├── .github/
│   └── workflows/
│       ├── deploy.yml      # CI/CD pipeline
│       └── cron.yml        # Scheduled jobs
├── app/
│   ├── app/                # Next.js pages
│   ├── entities/           # Database entities
│   ├── lib/                # Core application logic
│   ├── migrations/         # Database migrations
│   ├── shared/             # Shared components
│   ├── Dockerfile          # Production Docker image
│   ├── package.json
│   └── .env.local.example
├── docs/
│   └── setup/              # This documentation
├── CLAUDE.md
└── README.md
```

---

## Create Required Files (If Missing)

### Dockerfile

If `app/Dockerfile` doesn't exist, create it:

```dockerfile
# app/Dockerfile
FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1
ENV NODE_ENV production

RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### GitHub Actions Workflows

Ensure these files exist in `.github/workflows/`:

- `deploy.yml` - CI/CD pipeline (should already exist)
- `cron.yml` - Scheduled jobs (should already exist)

---

## Set Up GitHub Secrets

Navigate to **Settings** > **Secrets and variables** > **Actions**

You'll add these secrets later as you set up each service:

| Secret | Added In Step |
|--------|---------------|
| `DIGITALOCEAN_ACCESS_TOKEN` | Step 3 |
| `REGISTRY_NAME` | Step 3 |
| `DATABASE_URL` | Step 4 |
| `APP_ID` | Step 8 |
| `APP_URL` | Step 8 |
| `CRON_SECRET` | Step 8 |

---

## Verify Local Development Works

Before proceeding, ensure the app runs locally:

```bash
cd app

# Copy environment template
cp .env.local.example .env.local

# Start the database (requires Docker)
LOCAL_DB_PORT=5432 docker compose up -d postgres

# Install dependencies
npm install

# Run database migrations
npm run migration:up

# Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to verify the app runs.

---

## Troubleshooting

### Push Rejected

```bash
# If you get "failed to push some refs"
git pull origin main --rebase
git push origin main
```

### Permission Denied

```bash
# If using SSH and getting permission denied
# Check your SSH key is added to GitHub
ssh -T git@github.com

# Or switch to HTTPS
git remote set-url origin https://github.com/YOUR_USERNAME/dibgifts.git
```

### Large Files Warning

If you have large files, consider using Git LFS:

```bash
# Install Git LFS
brew install git-lfs

# Track large file types
git lfs track "*.psd"
git lfs track "*.zip"

# Add .gitattributes and commit
git add .gitattributes
git commit -m "Configure Git LFS"
```

---

## Checklist

- [ ] Repository created/forked on GitHub
- [ ] Code pushed to main branch
- [ ] Branch protection configured (recommended)
- [ ] Repository structure verified
- [ ] Dockerfile exists in `app/`
- [ ] GitHub Actions workflows exist
- [ ] Local development works

---

## Next Step

[Step 3: DigitalOcean Account Setup](03-digitalocean-account.md)
