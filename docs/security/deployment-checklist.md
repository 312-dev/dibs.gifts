# Production Security Deployment Checklist

This checklist must be completed before deploying to production. Each item addresses a specific security vulnerability identified in the security audit.

---

## Pre-Deployment Requirements

### Environment Variables (CRITICAL)

These environment variables **MUST** be set with secure values. The application will fail or be vulnerable without them.

| Variable | Requirement | How to Generate |
|----------|-------------|-----------------|
| `NEXTAUTH_SECRET` | 32+ character random string | `openssl rand -base64 32` |
| `ENCRYPTION_KEY` | Exactly 32 characters | `openssl rand -base64 24 \| head -c 32` |
| `CRON_SECRET` | 32+ character random string | `openssl rand -base64 32` |
| `DATABASE_URL` | Production database with strong password | Use managed database credentials |
| `NEXTAUTH_URL` | Full HTTPS URL | `https://yourdomain.com` |
| `SMTP_HOST` | SMTP server hostname | Your email provider |
| `SMTP_PORT` | TLS port (465 or 587) | 465 for implicit TLS |
| `SMTP_USER` | SMTP username | Your email credentials |
| `SMTP_PASS` | SMTP password/app password | Use app-specific password |

**Verification:**
```bash
# Ensure no default values are used
grep -r "default-key" . --include="*.ts" --include="*.js"
# Should return no matches in production build
```

---

## Security Configuration Checklist

### 1. Infrastructure

- [ ] **Cloudflare configured** per [cloudflare-config.md](./cloudflare-config.md)
- [ ] **SSL/TLS enabled** with valid certificate
- [ ] **HTTPS enforced** (HTTP redirects to HTTPS)
- [ ] **Database access restricted** (not publicly accessible)
- [ ] **Environment variables set** via secure secrets manager (not in code/git)

### 2. Authentication

- [ ] **NEXTAUTH_SECRET** is a cryptographically random 32+ character string
- [ ] **Session duration** is appropriate (currently 24 hours recommended)
- [ ] **Password requirements** enforce 12+ characters with complexity
- [ ] **Rate limiting** configured in Cloudflare for auth endpoints

### 3. Encryption

- [ ] **ENCRYPTION_KEY** is exactly 32 characters, randomly generated
- [ ] **No fallback encryption key** in code (application fails without env var)
- [ ] **Shipping addresses encrypted** with AES-256-GCM

### 4. API Security

- [ ] **`/api/setup-db` removed or protected** with admin authentication
- [ ] **Rate limiting active** on all public procedures
- [ ] **CORS configured** to allow only your domain
- [ ] **CSRF protection** via SameSite cookies (default in NextAuth)

### 5. Email Security

- [ ] **SMTP uses TLS** (`secure: true` or port 465)
- [ ] **Email templates** don't expose sensitive data
- [ ] **FROM address** is properly configured and authenticated (SPF/DKIM)

### 6. File Upload Security

- [ ] **Upload directory** is not publicly listable
- [ ] **File size limits** enforced (MAX_FILE_SIZE)
- [ ] **File types validated** by content (not just extension)

### 7. Cron Jobs

- [ ] **CRON_SECRET** is set and kept confidential
- [ ] **Cron endpoint** only accessible with valid Bearer token
- [ ] **Cron schedule** configured in hosting platform (Vercel, etc.)

---

## Post-Deployment Verification

### Security Headers Test
Visit [securityheaders.com](https://securityheaders.com) and verify:
- [ ] X-Frame-Options: DENY
- [ ] X-Content-Type-Options: nosniff
- [ ] Strict-Transport-Security present
- [ ] Content-Security-Policy present

### SSL Test
Visit [ssllabs.com/ssltest](https://www.ssllabs.com/ssltest/) and verify:
- [ ] Grade A or higher
- [ ] No TLS 1.0/1.1
- [ ] Valid certificate chain

### Functional Tests
- [ ] Login works with valid credentials
- [ ] Login fails with invalid credentials (no detailed error)
- [ ] Password reset email sends correctly
- [ ] Magic link authentication works
- [ ] File uploads work and are served correctly
- [ ] Rate limiting triggers on excessive requests

---

## Ongoing Security Maintenance

### Weekly
- [ ] Review Cloudflare security analytics
- [ ] Check for blocked requests/attacks
- [ ] Monitor error logs for anomalies

### Monthly
- [ ] Run `npm audit` and update vulnerable packages
- [ ] Review NextAuth.js changelog for security updates
- [ ] Rotate CRON_SECRET if needed
- [ ] Review user reports of suspicious activity

### Quarterly
- [ ] Full security audit of new features
- [ ] Review and update CSP policy
- [ ] Test backup and recovery procedures
- [ ] Review access logs for suspicious patterns

### Annually
- [ ] Rotate ENCRYPTION_KEY (requires re-encrypting all shipping addresses)
- [ ] Rotate NEXTAUTH_SECRET (will invalidate all sessions)
- [ ] Review and update this checklist
- [ ] Penetration testing (if applicable)

---

## Known Limitations

The following items are documented as accepted risks or require future work:

| Item | Status | Notes |
|------|--------|-------|
| next-auth beta version | Monitor | Watch for stable v5 release |
| JWT stateless tokens | Accepted | Cannot revoke individual tokens |
| Soft delete grace period | Implemented | 30-day recovery window |
| SVG upload XSS | Mitigated | Converted to JPEG for display |

---

## Emergency Procedures

### Suspected Breach
1. Enable Cloudflare "Under Attack Mode"
2. Rotate all secrets immediately:
   - `NEXTAUTH_SECRET`
   - `ENCRYPTION_KEY`
   - `CRON_SECRET`
   - Database password
3. Review access logs
4. Notify affected users if data exposed

### Credential Leak
1. Rotate leaked credential immediately
2. If `ENCRYPTION_KEY` leaked:
   - Generate new key
   - Re-encrypt all shipping addresses
   - Invalidate old encrypted data
3. Force password reset for affected accounts

### DDoS Attack
1. Enable Cloudflare "Under Attack Mode"
2. Increase rate limiting thresholds
3. Enable JavaScript challenge on all requests
4. Contact Cloudflare support if sustained

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Developer | | | |
| Security Reviewer | | | |
| Operations | | | |
