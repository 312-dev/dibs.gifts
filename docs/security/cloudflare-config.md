# Cloudflare Security Configuration

This document outlines the recommended Cloudflare (Free Tier) configuration for the Adams Family Wishlist application. These settings provide defense-in-depth security without requiring application code changes.

## Prerequisites

- Domain configured with Cloudflare DNS (orange cloud enabled)
- SSL/TLS encryption mode set to "Full (strict)"

---

## 1. Rate Limiting Rules

Navigate to: **Security → WAF → Rate limiting rules**

Create the following rules (10 free rules available):

### Rule 1: Authentication Endpoints
```
Name: Limit Auth Requests
Expression: (http.request.uri.path contains "/api/auth")
Action: Block
Rate: 10 requests per minute per IP
Duration: 1 minute
```

### Rule 2: Password Reset
```
Name: Limit Password Reset
Expression: (http.request.uri.path contains "/api/trpc" and http.request.uri.query contains "user.initiatePasswordReset")
Action: Block
Rate: 3 requests per hour per IP
Duration: 1 hour
```

### Rule 3: Email Verification
```
Name: Limit Email Verification
Expression: (http.request.uri.path contains "/api/trpc" and http.request.uri.query contains "user.verifyEmailChange")
Action: Block
Rate: 5 requests per minute per IP
Duration: 1 minute
```

### Rule 4: Bookmarklet Token Validation
```
Name: Limit Bookmarklet Validation
Expression: (http.request.uri.path contains "/api/trpc" and http.request.uri.query contains "user.validateBookmarkletToken")
Action: Block
Rate: 10 requests per minute per IP
Duration: 1 minute
```

### Rule 5: Group Join
```
Name: Limit Group Join
Expression: (http.request.uri.path contains "/api/trpc" and http.request.uri.query contains "group.joinGroup")
Action: Block
Rate: 5 requests per minute per IP
Duration: 1 minute
```

### Rule 6: Login Attempts
```
Name: Limit Login
Expression: (http.request.uri.path eq "/api/auth/callback/credentials")
Action: Block
Rate: 5 requests per minute per IP
Duration: 10 minutes
```

### Rule 7: API Abuse Prevention
```
Name: General API Rate Limit
Expression: (http.request.uri.path contains "/api/trpc")
Action: Block
Rate: 100 requests per minute per IP
Duration: 1 minute
```

---

## 2. Security Headers (Transform Rules)

Navigate to: **Rules → Transform Rules → Modify Response Header**

Create a new rule:

```
Name: Security Headers
Expression: (true)
Action: Set static headers
```

Add the following headers:

| Header Name | Value |
|-------------|-------|
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `X-XSS-Protection` | `1; mode=block` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com https://images.pexels.com; font-src 'self'; connect-src 'self'; frame-ancestors 'none';` |

> **Note:** The CSP allows `unsafe-inline` and `unsafe-eval` for Next.js compatibility. Consider tightening after testing.

---

## 3. SSL/TLS Settings

Navigate to: **SSL/TLS → Overview**

| Setting | Value |
|---------|-------|
| Encryption mode | Full (strict) |
| Always Use HTTPS | On |
| Minimum TLS Version | TLS 1.2 |
| TLS 1.3 | On |
| Automatic HTTPS Rewrites | On |

Navigate to: **SSL/TLS → Edge Certificates**

| Setting | Value |
|---------|-------|
| HSTS | Enable |
| Max Age | 6 months (15768000 seconds) |
| Include subdomains | On |
| Preload | On (only if ready for HSTS preload list) |
| No-Sniff Header | On |

---

## 4. Bot Protection

Navigate to: **Security → Bots**

| Setting | Value |
|---------|-------|
| Bot Fight Mode | On |
| JavaScript Detections | On |

---

## 5. Security Level

Navigate to: **Security → Settings**

| Setting | Value |
|---------|-------|
| Security Level | Medium |
| Challenge Passage | 30 minutes |
| Browser Integrity Check | On |

---

## 6. Firewall Rules (Optional)

Navigate to: **Security → WAF → Custom rules**

### Block Suspicious User Agents
```
Name: Block Bad Bots
Expression: (http.user_agent contains "sqlmap") or
            (http.user_agent contains "nikto") or
            (http.user_agent contains "nmap") or
            (http.user_agent contains "masscan")
Action: Block
```

### Block Non-Browser API Access (Optional - Use with caution)
```
Name: API Browser Only
Expression: (http.request.uri.path contains "/api/trpc") and
            not (http.user_agent contains "Mozilla")
Action: Challenge (Managed)
```

---

## 7. Page Rules (Optional)

Navigate to: **Rules → Page Rules**

### Cache Static Assets
```
URL: *yourdomain.com/uploads/*
Settings: Cache Level: Cache Everything, Edge Cache TTL: 1 month
```

### Bypass Cache for API
```
URL: *yourdomain.com/api/*
Settings: Cache Level: Bypass
```

---

## 8. Monitoring

### Enable Under Attack Mode (Emergency Only)

If experiencing a DDoS attack:
1. Navigate to **Overview**
2. Click **Under Attack Mode** → On

This adds a JavaScript challenge to all requests.

### Review Analytics

Regularly check:
- **Security → Overview** - Blocked threats
- **Security → Events** - Detailed attack logs
- **Analytics → Security** - Threat patterns

---

## Verification Checklist

After configuration, verify:

- [ ] SSL certificate is valid and trusted
- [ ] HTTPS redirects work (`http://` → `https://`)
- [ ] Security headers present (use [securityheaders.com](https://securityheaders.com))
- [ ] Rate limiting triggers on excessive requests
- [ ] Bot Fight Mode challenges suspicious traffic
- [ ] Application still functions normally

---

## Limitations

Cloudflare Free Tier **cannot** protect against:

- Application-level authorization bugs (IDOR, privilege escalation)
- Weak encryption or token generation
- SQL/NoSQL injection (WAF is Pro+ only)
- Business logic vulnerabilities
- Stored XSS in database

These require application code fixes as outlined in the deployment security checklist.
