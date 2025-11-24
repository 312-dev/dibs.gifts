# Step 7: DNS Setup (Cloudflare)

This guide walks you through setting up Cloudflare for DNS management, CDN, SSL, and security.

---

## Why Cloudflare?

- **Free tier:** All essential features at no cost
- **Global CDN:** Edge caching worldwide
- **DDoS protection:** Automatic attack mitigation
- **SSL/TLS:** Free certificates and automatic HTTPS
- **DNS:** Fast propagation (seconds, not hours)
- **Security:** WAF, bot protection, rate limiting

---

## Add Your Domain to Cloudflare

### 1. Sign Up / Sign In

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Create an account or sign in

### 2. Add Site

1. Click **Add a Site**
2. Enter your domain: `yourdomain.com`
3. Click **Continue**

### 3. Select Plan

1. Select the **Free** plan
2. Click **Continue**

### 4. Review DNS Records

Cloudflare will scan your existing DNS records:
- Review the imported records
- You'll add more records later
- Click **Continue**

### 5. Update Nameservers

Cloudflare provides two nameservers. Update them at your domain registrar:

Example nameservers:
```
aria.ns.cloudflare.com
ivan.ns.cloudflare.com
```

**At your registrar:**
1. Log in to your domain registrar (Namecheap, GoDaddy, etc.)
2. Find DNS/Nameserver settings
3. Replace existing nameservers with Cloudflare's
4. Save changes

**Propagation time:** Usually 5-30 minutes, can take up to 24 hours.

### 6. Complete Setup

1. Click **Done, check nameservers**
2. Cloudflare will verify once propagation completes
3. You'll receive an email when active

---

## Configure DNS Records

Once your domain is active in Cloudflare, add the required DNS records.

### Navigate to DNS Settings

1. Click on your domain in Cloudflare dashboard
2. Click **DNS** > **Records**

### Required Records

#### Application (App Platform)

After deploying to App Platform (Step 8), you'll get a URL like:
`dibgifts-xxxxx.ondigitalocean.app`

Add these records:

| Type | Name | Content | Proxy Status |
|------|------|---------|--------------|
| CNAME | `@` | `dibgifts-xxxxx.ondigitalocean.app` | Proxied (orange) |
| CNAME | `www` | `dibgifts-xxxxx.ondigitalocean.app` | Proxied (orange) |

**Note:** Root CNAME records may require "CNAME flattening" which Cloudflare handles automatically.

#### Amazon SES (Email)

From Step 6, add these records:

| Type | Name | Content |
|------|------|---------|
| CNAME | `xxxx._domainkey` | `xxxx.dkim.amazonses.com` |
| CNAME | `yyyy._domainkey` | `yyyy.dkim.amazonses.com` |
| CNAME | `zzzz._domainkey` | `zzzz.dkim.amazonses.com` |
| TXT | `@` | `v=spf1 include:amazonses.com ~all` |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com` |

If using custom MAIL FROM:
| Type | Name | Content |
|------|------|---------|
| MX | `mail` | `10 feedback-smtp.us-east-1.amazonses.com` |
| TXT | `mail` | `v=spf1 include:amazonses.com ~all` |

#### CDN (Spaces Custom Domain - Optional)

If using a custom domain for Spaces CDN:
| Type | Name | Content |
|------|------|---------|
| CNAME | `cdn` | `dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com` |

---

## Configure SSL/TLS

### 1. SSL/TLS Mode

1. Click **SSL/TLS** > **Overview**
2. Select **Full (strict)**

This ensures:
- Traffic is encrypted between user and Cloudflare
- Traffic is encrypted between Cloudflare and App Platform
- Certificates are validated end-to-end

### 2. Edge Certificates

Go to **SSL/TLS** > **Edge Certificates**:

| Setting | Value |
|---------|-------|
| **Always Use HTTPS** | On |
| **HTTP Strict Transport Security (HSTS)** | Enable (see below) |
| **Minimum TLS Version** | TLS 1.2 |
| **TLS 1.3** | On |
| **Automatic HTTPS Rewrites** | On |

### 3. Enable HSTS

1. Click **Enable HSTS**
2. Configure:
   - Max Age: 6 months (15768000 seconds)
   - Include subdomains: On
   - Preload: On (only if ready for HSTS preload list)
   - No-Sniff Header: On
3. Acknowledge the warning
4. Click **Save**

---

## Configure Security Settings

### 1. Security Level

Go to **Security** > **Settings**:

| Setting | Value |
|---------|-------|
| **Security Level** | Medium |
| **Challenge Passage** | 30 minutes |
| **Browser Integrity Check** | On |

### 2. Bot Fight Mode

Go to **Security** > **Bots**:

| Setting | Value |
|---------|-------|
| **Bot Fight Mode** | On |
| **JavaScript Detections** | On |

### 3. Rate Limiting Rules

Go to **Security** > **WAF** > **Rate limiting rules**

Create these rules (Cloudflare Free allows 10 rules):

#### Rule 1: Authentication Endpoints

```
Name: Limit Auth Requests
Expression: (http.request.uri.path contains "/api/auth")
Rate: 10 requests per minute per IP
Action: Block
Duration: 1 minute
```

#### Rule 2: Login Attempts

```
Name: Limit Login
Expression: (http.request.uri.path eq "/api/auth/callback/credentials")
Rate: 5 requests per minute per IP
Action: Block
Duration: 10 minutes
```

#### Rule 3: General API

```
Name: General API Rate Limit
Expression: (http.request.uri.path contains "/api/trpc")
Rate: 100 requests per minute per IP
Action: Block
Duration: 1 minute
```

See [../security/cloudflare-config.md](../security/cloudflare-config.md) for complete rate limiting configuration.

---

## Configure Security Headers

Go to **Rules** > **Transform Rules** > **Modify Response Header**

Create a new rule:

**Name:** Security Headers
**Expression:** `(true)` (applies to all requests)

**Add headers:**

| Operation | Header Name | Value |
|-----------|-------------|-------|
| Set static | X-Frame-Options | DENY |
| Set static | X-Content-Type-Options | nosniff |
| Set static | X-XSS-Protection | 1; mode=block |
| Set static | Referrer-Policy | strict-origin-when-cross-origin |
| Set static | Permissions-Policy | camera=(), microphone=(), geolocation=() |

---

## Configure Page Rules (Optional)

Go to **Rules** > **Page Rules**

### Cache API Bypass

```
URL: *yourdomain.com/api/*
Settings: Cache Level = Bypass
```

### Cache Static Assets

```
URL: *yourdomain.com/_next/static/*
Settings:
  - Cache Level = Cache Everything
  - Edge Cache TTL = 1 month
```

---

## Configure Performance

### 1. Speed Settings

Go to **Speed** > **Optimization**:

| Setting | Value |
|---------|-------|
| **Auto Minify** | JavaScript, CSS, HTML |
| **Brotli** | On |
| **Rocket Loader** | Off (can break Next.js) |
| **Mirage** | Off (free tier) |
| **Polish** | Off (Pro feature) |

### 2. Caching

Go to **Caching** > **Configuration**:

| Setting | Value |
|---------|-------|
| **Caching Level** | Standard |
| **Browser Cache TTL** | Respect Existing Headers |

---

## Verify DNS Configuration

### Check DNS Propagation

Use these tools to verify DNS has propagated:

1. [dnschecker.org](https://dnschecker.org)
2. [whatsmydns.net](https://www.whatsmydns.net)

```bash
# Or use dig
dig yourdomain.com +short
dig www.yourdomain.com +short

# Check nameservers
dig yourdomain.com NS +short
```

### Verify SSL

```bash
# Check certificate
curl -vI https://yourdomain.com 2>&1 | grep -i "SSL certificate"

# Or use SSL Labs
# Visit: https://www.ssllabs.com/ssltest/analyze.html?d=yourdomain.com
```

### Verify Security Headers

```bash
# Check headers
curl -I https://yourdomain.com

# Or use securityheaders.com
# Visit: https://securityheaders.com/?q=yourdomain.com
```

---

## Emergency: Under Attack Mode

If your site is under attack:

1. Go to Cloudflare dashboard
2. Click **Overview**
3. Enable **Under Attack Mode**

This adds a JavaScript challenge to all requests, blocking most automated attacks.

**Remember to disable it** once the attack subsides.

---

## Troubleshooting

### "DNS record not found"

- Wait for nameserver propagation (up to 24 hours)
- Verify nameservers are updated at registrar
- Check Cloudflare dashboard for any errors

### "SSL handshake failed"

- Ensure SSL/TLS mode is set to "Full (strict)"
- Verify the origin (App Platform) has a valid SSL certificate
- Wait a few minutes for certificate provisioning

### "Too many redirects"

- Check SSL/TLS mode is "Full" or "Full (strict)", not "Flexible"
- Ensure App Platform is configured for HTTPS

### "Connection timed out"

- Verify DNS records point to correct destination
- Check App Platform is running
- Verify no firewall blocking Cloudflare IPs

### Email issues after adding Cloudflare

- Ensure MX records are set correctly (not proxied)
- Email-related records (MX, SPF) should NOT be proxied (gray cloud)

---

## DNS Records Summary

After completing this setup, you should have these records:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| CNAME | @ | dibgifts-xxxxx.ondigitalocean.app | Proxied |
| CNAME | www | dibgifts-xxxxx.ondigitalocean.app | Proxied |
| CNAME | xxxx._domainkey | xxxx.dkim.amazonses.com | DNS only |
| CNAME | yyyy._domainkey | yyyy.dkim.amazonses.com | DNS only |
| CNAME | zzzz._domainkey | zzzz.dkim.amazonses.com | DNS only |
| TXT | @ | v=spf1 include:amazonses.com ~all | - |
| TXT | _dmarc | v=DMARC1; p=quarantine; ... | - |
| MX | mail | 10 feedback-smtp.us-east-1.amazonses.com | DNS only |
| TXT | mail | v=spf1 include:amazonses.com ~all | - |
| CNAME | cdn (optional) | dibgifts-uploads.nyc3.cdn... | DNS only |

---

## Checklist

- [ ] Domain added to Cloudflare
- [ ] Nameservers updated at registrar
- [ ] Domain is active (green checkmark in Cloudflare)
- [ ] Application DNS records added
- [ ] Email (SES) DNS records added
- [ ] SSL/TLS set to Full (strict)
- [ ] HSTS enabled
- [ ] Security settings configured
- [ ] Rate limiting rules created
- [ ] Security headers configured
- [ ] SSL certificate verified
- [ ] DNS propagation verified

---

## Next Step

[Step 8: App Platform Deployment](08-app-platform-deploy.md)
