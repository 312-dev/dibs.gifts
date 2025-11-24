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
| **Cluster name** | `dibgifts-db` |
| **Project** | Default (or create a new one) |
| **Tags** | `dibgifts`, `production` |

#### 3. Create the Cluster

Click **Create Database Cluster**

The database will take 5-10 minutes to provision.

---

### Option B: Using doctl CLI

```bash
# Create the database cluster
doctl databases create dibgifts-db \
  --engine pg \
  --version 16 \
  --region nyc3 \
  --size db-s-1vcpu-1gb \
  --num-nodes 1

# Wait for it to be ready (takes a few minutes)
doctl databases list

# Output when ready:
# ID          Name          Engine    Version    Status    Region
# xxx-xxx     dibgifts-db   pg        16         online    nyc3
```

---

## Configure Database

### 1. Create Application Database

By default, DigitalOcean creates a database called `defaultdb`. Create a dedicated database:

#### Using Console:

1. Click on your database cluster
2. Go to **Users & Databases** tab
3. In the **Databases** section, click **Add Database**
4. Name: `dibgifts`
5. Click **Save**

#### Using doctl:

```bash
# Get your database cluster ID
doctl databases list
# Note the ID column

# Create a new database
doctl databases db create YOUR_DATABASE_ID dibgifts
```

### 2. Create Application User (Optional but Recommended)

Create a dedicated user instead of using `doadmin`:

#### Using Console:

1. In **Users & Databases** tab
2. Click **Add User**
3. Name: `dibgifts_app`
4. Click **Save**
5. Note the generated password

#### Using doctl:

```bash
doctl databases user create YOUR_DATABASE_ID dibgifts_app
```

---

## Get Connection String

### 1. Navigate to Connection Details

1. Click on your database cluster
2. Go to **Overview** tab
3. Find the **Connection details** section

### 2. Copy Direct Connection String

The Overview tab shows the **direct connection** string (port 25060):

```
postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25060/dibgifts?sslmode=require
```

**Note:** This is the direct connection. For production, you should create a connection pool (see [Connection Pooling Setup](#connection-pooling-setup) below) and use the pool's connection string instead.

### 3. Save for Local Development

For local development and running migrations, you can use the direct connection:

```bash
# Direct connection (for local dev/migrations)
DATABASE_URL="postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25060/dibgifts?sslmode=require"
```

For production deployment, you'll use the connection pool URL after creating a pool.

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
psql "postgresql://doadmin:PASSWORD@HOST:25061/dibgifts?sslmode=require"

# You should see:
# dibgifts=>

# Run a simple query
SELECT version();

# Exit
\q
```

### 3. Test from Application

Update your local `.env.local`:

```bash
# app/.env.local
DATABASE_URL="postgresql://doadmin:PASSWORD@HOST:25061/dibgifts?sslmode=require"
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

## Connection Pooling Setup

DigitalOcean provides built-in connection pooling via PgBouncer. Connection pooling is **essential** for production deployments as it efficiently manages database connections and prevents connection exhaustion.

DigitalOcean provides approximately **25 connections per 1 GB of RAM**, with 3 reserved for maintenance.

### Why Connection Pooling?

- **Prevents connection exhaustion:** Serverless/edge functions can quickly exhaust direct connections
- **Better performance:** Reuses existing connections instead of creating new ones
- **Required for App Platform:** Highly recommended when running on DigitalOcean App Platform
- **Handles idle connections:** Ideal when you have many clients that maintain idle connections

### Create a Connection Pool

#### Using Console (Recommended):

1. Go to your database cluster in DigitalOcean
2. Click the **Connection Pools** tab
3. Click **Create a Pool**
4. Configure the pool:

| Setting | Value |
|---------|-------|
| **Pool Name** | `dibgifts-pool` |
| **Database** | `dibgifts` |
| **User** | `doadmin` (or your app user) |
| **Mode** | `Transaction` (recommended - see modes below) |
| **Pool Size** | `22` (for 1GB tier, adjust based on your tier) |

5. Click **Create Pool**

#### Using doctl CLI:

```bash
# Get your database cluster ID first
doctl databases list

# Create a connection pool
doctl databases pool create YOUR_DATABASE_ID dibgifts-pool \
  --db dibgifts \
  --user doadmin \
  --mode transaction \
  --size 22

# List existing pools
doctl databases pool list YOUR_DATABASE_ID

# Get pool details
doctl databases pool get YOUR_DATABASE_ID dibgifts-pool
```

### Pool Modes Explained

**Important:** The pool mode cannot be changed after creation. Choose carefully.

| Mode | Description | Use Case |
|------|-------------|----------|
| **Transaction** (default) | Connection returned to pool after each transaction completes | Best for serverless, App Platform, and apps with many idle connections |
| **Session** | Connection held until client disconnects | Required for prepared statements or advisory locks |
| **Statement** | Connection returned after each statement (most restrictive) | Only for apps with autocommit enabled |

**Recommendation:** Use **Transaction** mode for this application.

### Get Pool Connection String

After creating the pool:

1. In the **Connection Pools** tab, find your pool
2. Click **Connection details** (or the info icon)
3. You'll see the connection info in three formats:
   - **Connection parameters** (individual fields)
   - **Connection string** (full URL)
   - **Flags** (command-line format)

Copy the **Connection string**. It will look like:

```bash
# Pool URL (use this for production DATABASE_URL)
postgresql://doadmin:PASSWORD@db-postgresql-nyc3-xxxxx-do-user-xxxxx-0.b.db.ondigitalocean.com:25061/dibgifts-pool?sslmode=require
```

**Note:** The pool connection uses port **25061** and the path is the **pool name** (not the database name).

### Pool Size Guidelines

DigitalOcean provides ~25 connections per 1 GB RAM, minus 3 reserved for maintenance:

| Database Tier | Available Connections | Recommended Pool Size |
|---------------|----------------------|----------------------|
| Basic (1GB) | ~22 | 20 |
| Basic (2GB) | ~47 | 44 |
| Basic (4GB) | ~97 | 90 |

Leave a few connections free for running migrations and admin tasks directly.

### Important Notes

- **Pool passwords are plaintext** in connection settings—keep them secure
- **Don't use `pg_dump` with transaction mode pools**—connect directly to the cluster for backups
- **Use direct connection for migrations**—run `npm run migration:up:direct` which uses `DATABASE_URL_DIRECT` (port 25060), not the pool

### Migration Configuration

For deployments, you need **two** database connection strings:

| Variable | Port | Use |
|----------|------|-----|
| `DATABASE_URL` | 25061 (pool) | App runtime |
| `DATABASE_URL_DIRECT` | 25060 (direct) | Migrations |

The `migration:up:direct` script automatically uses `DATABASE_URL_DIRECT`:

```bash
# In package.json:
"migration:up:direct": "DATABASE_URL=$DATABASE_URL_DIRECT mikro-orm migration:up"
```

**Why two connections?**
- MikroORM's `ensureDatabase` check doesn't work with connection poolers
- Direct connections are required for schema changes
- Pool connections are better for runtime (connection reuse, limits)

### Verify Pool is Working

```bash
# Test the pool connection (use your actual pool connection string)
psql "postgresql://doadmin:PASSWORD@HOST:25061/dibgifts-pool?sslmode=require"

# You should see the pool name in the prompt:
# dibgifts-pool=>

# Check it's working
SELECT 1;
```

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
doctl databases db create YOUR_DATABASE_ID dibgifts

# Or via psql
CREATE DATABASE dibgifts;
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
- [ ] Application database created (`dibgifts`)
- [ ] Connection pool created (`dibgifts-pool`)
- [ ] Pool connection string obtained (port 25061)
- [ ] Direct connection string obtained (port 25060)
- [ ] Trusted sources configured
- [ ] Local connection tested
- [ ] Migrations run successfully
- [ ] GitHub/App secrets added:
  - [ ] `DATABASE_URL` - pool URL (port 25061) for runtime
  - [ ] `DATABASE_URL_DIRECT` - direct URL (port 25060) for migrations

---

## Next Step

[Step 5: File Storage (Spaces)](05-spaces-storage.md)
