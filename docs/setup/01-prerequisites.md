# Step 1: Prerequisites

Before starting the setup process, ensure you have the following accounts, tools, and resources ready.

---

## Required Accounts

You'll need to create accounts on these services (all have free tiers or trials):

| Service | Purpose | Sign Up Link |
|---------|---------|--------------|
| GitHub | Source control, CI/CD | [github.com/signup](https://github.com/signup) |
| DigitalOcean | Hosting, database, storage | [digitalocean.com](https://cloud.digitalocean.com/registrations/new) |
| Amazon Web Services | Transactional email (SES) | [aws.amazon.com](https://portal.aws.amazon.com/billing/signup) |
| Cloudflare | DNS, CDN, DDoS protection | [cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) |
| Unsplash (optional) | Banner image search | [unsplash.com/developers](https://unsplash.com/developers) |

---

## Required Tools

Install these tools on your local machine:

### 1. Node.js 20+

```bash
# Check if installed
node --version  # Should be v20.x or higher

# Install via Homebrew (macOS)
brew install node@20

# Or download from nodejs.org
```

### 2. Git

```bash
# Check if installed
git --version

# Install via Homebrew (macOS)
brew install git

# Or download from git-scm.com
```

### 3. Docker (for local development)

```bash
# Check if installed
docker --version

# Install Docker Desktop from docker.com/products/docker-desktop
```

### 4. DigitalOcean CLI (doctl)

```bash
# Install via Homebrew (macOS)
brew install doctl

# Or download from github.com/digitalocean/doctl/releases

# Verify installation
doctl version
```

### 5. AWS CLI (for SES setup)

```bash
# Install via Homebrew (macOS)
brew install awscli

# Or follow instructions at aws.amazon.com/cli

# Verify installation
aws --version
```

---

## Domain Name

You need a domain name for your production deployment. This guide assumes you already own a domain.

**Where to buy a domain:**
- [Namecheap](https://www.namecheap.com)
- [Google Domains](https://domains.google)
- [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/) (good if using Cloudflare DNS)
- [Porkbun](https://porkbun.com)

**Example domain:** `dib.gifts` or `wishlist.yourdomain.com`

---

## Generate Security Keys

You'll need several cryptographic keys. Generate them now and save them securely:

```bash
# NextAuth session secret (32+ characters)
openssl rand -base64 32
# Example output: K7xJ9mN2pQrStUvWxYz1AbCdEfGhIjKlMnOpQrSt

# Encryption key for sensitive data (64 hex characters = 32 bytes)
openssl rand -hex 32
# Example output: 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b

# Cron job secret (32+ characters)
openssl rand -base64 32
# Example output: Yz1AbCdEfGhIjKlMnOpQrStUvWxK7xJ9mN2pQrSt
```

**Save these somewhere secure!** You'll need them later. Consider using a password manager.

| Key | Where It's Used |
|-----|-----------------|
| `NEXTAUTH_SECRET` | Session encryption |
| `ENCRYPTION_KEY` | Encrypting shipping addresses |
| `CRON_SECRET` | Authenticating scheduled job requests |

---

## Checklist

Before proceeding to the next step, confirm:

- [ ] GitHub account created
- [ ] DigitalOcean account created
- [ ] AWS account created
- [ ] Cloudflare account created
- [ ] Node.js 20+ installed
- [ ] Git installed
- [ ] Docker Desktop installed
- [ ] `doctl` CLI installed
- [ ] AWS CLI installed
- [ ] Domain name purchased/owned
- [ ] Security keys generated and saved

---

## Estimated Costs

| Service | Monthly Cost | Notes |
|---------|--------------|-------|
| DigitalOcean App Platform | $5-12 | Basic instance |
| DigitalOcean Managed PostgreSQL | $15 | 1GB RAM, 10GB storage |
| DigitalOcean Spaces | $5 | 250GB storage, CDN included |
| Amazon SES | $1-5 | $0.10 per 1,000 emails |
| Cloudflare | $0 | Free tier |
| GitHub Actions | $0 | Free for public/private repos |
| **Total** | **$26-42** | |

---

## Next Step

[Step 2: GitHub Repository Setup](02-github-repository.md)
