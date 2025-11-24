# Step 3: DigitalOcean Account Setup

This guide walks you through setting up your DigitalOcean account, generating API tokens, and creating a container registry.

---

## Create DigitalOcean Account

### 1. Sign Up

1. Go to [cloud.digitalocean.com/registrations/new](https://cloud.digitalocean.com/registrations/new)
2. Sign up with email or connect with GitHub/Google
3. Verify your email address
4. Add a payment method (credit card or PayPal)

**Note:** DigitalOcean offers $200 in free credits for new accounts (check for current promotions).

### 2. Complete Account Setup

1. Choose your experience level
2. Select your primary use case (select "Deploy a web application")
3. Skip the team invitation for now

---

## Generate API Token

The API token is used by GitHub Actions to deploy your application.

### 1. Navigate to API Settings

1. Click your profile icon in the top-right
2. Select **API** from the dropdown
3. Or go directly to: [cloud.digitalocean.com/account/api/tokens](https://cloud.digitalocean.com/account/api/tokens)

### 2. Generate Personal Access Token

1. Click **Generate New Token**
2. Configure the token:
   - **Token name:** `dibgifts-github-actions`
   - **Expiration:** No expiry (or set a reminder to rotate)
   - **Scopes:** Select **Full Access** (Read and Write)
3. Click **Generate Token**
4. **Copy the token immediately** - it won't be shown again!

### 3. Save the Token

Save this token securely. You'll add it to GitHub secrets:

```
Token name: DIGITALOCEAN_ACCESS_TOKEN
Value: dop_v1_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## Create Container Registry

DigitalOcean Container Registry stores your Docker images.

### 1. Navigate to Container Registry

1. In the left sidebar, click **Container Registry**
2. Or go to: [cloud.digitalocean.com/registry](https://cloud.digitalocean.com/registry)

### 2. Create Registry

1. Click **Create Registry**
2. Configure:
   - **Name:** `dibgifts` (or your preferred name)
   - **Subscription plan:** Starter (Free - 500MB storage)
   - **Datacenter region:** Choose closest to your users (e.g., `NYC3`)
3. Click **Create Registry**

### 3. Note the Registry Name

Your registry URL will be: `registry.digitalocean.com/dibgifts`

Save this for GitHub secrets:
```
Secret name: REGISTRY_NAME
Value: dibgifts
```

---

## Configure doctl CLI

### 1. Authenticate doctl

```bash
# Run authentication
doctl auth init

# When prompted, paste your API token
# Enter your access token: dop_v1_xxxxxxxx...
```

### 2. Verify Authentication

```bash
# Check account info
doctl account get

# Should output your account details:
# Email                     Droplet Limit    Email Verified    UUID    Status
# you@example.com           10               true              xxx     active
```

### 3. Configure Container Registry Access

```bash
# Log in to the container registry
doctl registry login

# Verify registry access
doctl registry get

# Output:
# Name        Endpoint                                Region    Subscription Tier
# dibgifts    registry.digitalocean.com/dibgifts     nyc3      starter
```

---

## Add Secrets to GitHub

Now add the DigitalOcean credentials to your GitHub repository.

### 1. Navigate to GitHub Secrets

1. Go to your repository on GitHub
2. Click **Settings** > **Secrets and variables** > **Actions**
3. Click **New repository secret**

### 2. Add Required Secrets

Add these two secrets:

| Name | Value |
|------|-------|
| `DIGITALOCEAN_ACCESS_TOKEN` | Your API token (starts with `dop_v1_`) |
| `REGISTRY_NAME` | Your registry name (e.g., `dibgifts`) |

---

## Choose a Datacenter Region

Select a region for all your DigitalOcean resources. Use the same region for:
- Container Registry
- App Platform
- Managed Database
- Spaces

**Available Regions:**

| Region | Location | Code |
|--------|----------|------|
| New York 1 | New York, USA | `nyc1` |
| New York 3 | New York, USA | `nyc3` |
| San Francisco 3 | San Francisco, USA | `sfo3` |
| Amsterdam 3 | Amsterdam, Netherlands | `ams3` |
| Singapore 1 | Singapore | `sgp1` |
| London 1 | London, UK | `lon1` |
| Frankfurt 1 | Frankfurt, Germany | `fra1` |
| Toronto 1 | Toronto, Canada | `tor1` |
| Bangalore 1 | Bangalore, India | `blr1` |
| Sydney 1 | Sydney, Australia | `syd1` |

**Recommendation:** Choose the region closest to your primary users.

---

## Verify Setup with doctl

Run these commands to verify everything is configured:

```bash
# Check account
doctl account get

# Check registry
doctl registry get

# List available regions
doctl compute region list

# List available database options
doctl databases options engines

# Check API rate limits
doctl account ratelimit
```

---

## Troubleshooting

### "Unable to authenticate"

```bash
# Re-initialize authentication
doctl auth init

# Or specify token directly
doctl auth init --access-token YOUR_TOKEN
```

### "Registry not found"

```bash
# Verify registry exists
doctl registry get

# If not, create it
doctl registry create dibgifts --subscription-tier starter
```

### "Permission denied"

- Ensure your API token has **Full Access** (Read and Write)
- Try generating a new token

### Rate Limiting

DigitalOcean has API rate limits. If you hit them:

```bash
# Check current limits
doctl account ratelimit
```

---

## Checklist

- [ ] DigitalOcean account created
- [ ] Payment method added
- [ ] API token generated and saved
- [ ] Container registry created
- [ ] `doctl` CLI authenticated
- [ ] Region selected for all resources
- [ ] GitHub secrets added:
  - [ ] `DIGITALOCEAN_ACCESS_TOKEN`
  - [ ] `REGISTRY_NAME`

---

## Next Step

[Step 4: Database Setup](04-database-setup.md)
