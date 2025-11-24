# Step 4: Database Setup

This guide walks you through creating a managed PostgreSQL database on DigitalOcean.

---

## Why Managed PostgreSQL?

DigitalOcean Managed Databases provide:

- Automatic daily backups (7-day retention)
- Automatic security patches
- Point-in-time recovery
- Built-in connection pooling
- SSL encryption by default
- Monitoring dashboard
- Automatic failover (higher tiers)

**Cost:** Starting at $15/month for the basic tier.

---

## Create Database Cluster

### Option A: Using DigitalOcean Console (Recommended)

#### 1. Navigate to Databases

1. Go to [cloud.digitalocean.com/databases](https://cloud.digitalocean.com/databases)
2. Click **Create Database Cluster**

#### 2. Configure Database

| Setting | Value |
|---------|-------|
| **Engine** | PostgreSQL |
| **Version** | 16 (latest stable) |
| **Cluster configuration** | Basic (Shared CPU) |
| **Node plan** | 1 GB RAM / 1 vCPU / 10 GB Disk ($15/mo) |
| **Datacenter** | Same as your registry (e.g., `NYC3`) |
| **VPC Network** | Default |
| **Cluster name** | `wishlist-db` |
| **Project** | Default (or create a new one) |
| **Tags** | `wishlist`, `production` |

#### 3. Create the Cluster

Click **Create Database Cluster**

The database will take 5-10 minutes to provision.

---

### Option B: Using doctl CLI

```bash
# Create the database cluster
doctl databases create wishlist-db \
  --engine pg \
  --version 16 \
  --region nyc3 \
  --size db-s-1vcpu-1gb \
  --num-nodes 1

# Wait for it to be ready (takes a few minutes)
doctl databases list

# Output when ready:
# ID          Name          Engine    Version    Status    Region
# xxx-xxx     wishlist-db   pg        16         online    nyc3
```

---

## Configure Database

### 1. Create Application Database

By default, DigitalOcean creates a database called `defaultdb`. Create a dedicated database:

#### Using Console:

1. Click on your database cluster
2. Go to **Users & Databases** tab
3. In the **Databases** section, click **Add Database**
4. Name: `wishlist`
5. Click **Save**

#### Using doctl:

```bash
# Get your database cluster ID
doctl databases list
# Note the ID column

# Create a new database
doctl databases db create YOUR_DATABASE_ID wishlist
```

### 2. Create Application User (Optional but Recommended)

Create a dedicated user instead of using `doadmin`:

#### Using Console:

1. In **Users & Databases** tab
2. Click **Add User**
3. Name: `wishlist_app`
4. Click **Save**
5. Note the generated password

#### Using doctl:

```bash
doctl databases user create YOUR_DATABASE_ID wishlist_app
```

---

## Get Connection String

### 1. Navigate to Connection Details

1. Click on your database cluster
2. Go to **Overview** tab
3. Find the **Connection details** section

### 2. Copy Connection String

You'll see two connection strings:

**Direct Connection (Port 25060):**
```
postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25060/wishlist?sslmode=require
```

**Connection Pool (Port 25061) - Recommended:**
```
postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25061/wishlist?sslmode=require
```

**Always use the connection pool URL for production** - it handles connection limits better.

### 3. Construct Your DATABASE_URL

Replace the database name with `wishlist`:

```bash
# Format:
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require"

# Example with connection pooling:
DATABASE_URL="postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25061/wishlist?sslmode=require"
```

---

## Configure Trusted Sources (Firewall)

By default, managed databases are only accessible from your DigitalOcean resources.

### Add GitHub Actions IP Ranges

For migrations to run from GitHub Actions, you need to allow access:

#### Option A: Allow All IPs (Simpler, Less Secure)

1. Go to **Settings** tab
2. Under **Trusted Sources**, click **Edit**
3. Remove all entries (this allows any IP)
4. Click **Save**

#### Option B: Use VPN or Bastion (More Secure)

Run migrations from within your App Platform app instead of GitHub Actions:

```yaml
# In deploy.yml, add migration as a job command:
services:
  - name: web
    run_command: npm run migration:up && npm start
```

---

## Test Connection Locally

### 1. Install PostgreSQL Client

```bash
# macOS
brew install postgresql

# Or just use psql from Docker
docker run -it --rm postgres:16 psql "YOUR_DATABASE_URL"
```

### 2. Test Connection

```bash
# Test with psql
psql "postgresql://doadmin:PASSWORD@HOST:25061/wishlist?sslmode=require"

# You should see:
# wishlist=>

# Run a simple query
SELECT version();

# Exit
\q
```

### 3. Test from Application

Update your local `.env.local`:

```bash
# app/.env.local
DATABASE_URL="postgresql://doadmin:PASSWORD@HOST:25061/wishlist?sslmode=require"
```

Run migrations:

```bash
cd app
npm run migration:up
```

---

## Add to GitHub Secrets

Add the database URL to your GitHub repository:

1. Go to **Settings** > **Secrets and variables** > **Actions**
2. Click **New repository secret**
3. Add:

| Name | Value |
|------|-------|
| `DATABASE_URL` | Your complete connection string with password |

**Important:** Use the connection pool port (25061) in your DATABASE_URL.

---

## Database Maintenance

### View Logs

```bash
# Using doctl
doctl databases logs YOUR_DATABASE_ID

# Or view in console under Logs tab
```

### Check Metrics

In the DigitalOcean console:
1. Click your database cluster
2. View **Insights** tab for:
   - Active connections
   - CPU usage
   - Memory usage
   - Disk usage
   - Query statistics

### Backup Management

Automatic backups are included:

```bash
# List backups
doctl databases backups list YOUR_DATABASE_ID

# Restore from backup (creates new cluster)
doctl databases restore YOUR_DATABASE_ID --backup-id BACKUP_ID
```

### Manual Backup

```bash
# Using pg_dump
pg_dump "YOUR_DATABASE_URL" > backup.sql

# Restore
psql "YOUR_DATABASE_URL" < backup.sql
```

---

## Connection Pooling Settings

DigitalOcean provides built-in connection pooling (PgBouncer).

### Default Pool Configuration

- **Pool Mode:** Transaction (recommended for serverless)
- **Pool Size:** Varies by database tier
- **Port:** 25061 (vs 25060 for direct)

### View Pool Settings

1. Go to database cluster
2. Click **Settings** tab
3. View **Connection Pools** section

---

## Troubleshooting

### "Connection refused"

- Verify the host and port are correct
- Check trusted sources include your IP
- Ensure `?sslmode=require` is in the URL

### "SSL required"

Always include `?sslmode=require` in your connection string.

### "Too many connections"

- Use the connection pool URL (port 25061) instead of direct (25060)
- Check for connection leaks in your code
- Consider upgrading to a larger database tier

### "Database does not exist"

```bash
# Create the database
doctl databases db create YOUR_DATABASE_ID wishlist

# Or via psql
CREATE DATABASE wishlist;
```

### Migrations Failing

```bash
# Check current migration status
cd app
npm run migration:list

# Force re-run migrations
npm run migration:up -- --force
```

---

## Checklist

- [ ] Database cluster created
- [ ] Application database created (`wishlist`)
- [ ] Connection string obtained
- [ ] Trusted sources configured
- [ ] Local connection tested
- [ ] Migrations run successfully
- [ ] GitHub secret added (`DATABASE_URL`)

---

## Next Step

[Step 5: File Storage (Spaces)](05-spaces-storage.md)
