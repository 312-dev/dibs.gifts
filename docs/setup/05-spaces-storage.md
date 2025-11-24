# Step 5: File Storage (DigitalOcean Spaces)

This guide walks you through setting up DigitalOcean Spaces for file storage (avatars, banners, item images).

---

## Why DigitalOcean Spaces?

- **S3-compatible:** Works with standard S3 SDKs
- **Built-in CDN:** No extra cost, global distribution
- **Simple pricing:** $5/month flat rate
  - 250 GB storage included
  - 1 TB outbound transfer included
- **Easy setup:** Integrates seamlessly with other DigitalOcean services

---

## Create a Space

### Option A: Using Console (Recommended)

#### 1. Navigate to Spaces

1. Go to [cloud.digitalocean.com/spaces](https://cloud.digitalocean.com/spaces)
2. Click **Create Spaces Bucket**

#### 2. Configure Space

| Setting | Value |
|---------|-------|
| **Datacenter region** | Same as your database (e.g., `NYC3`) |
| **Enable CDN** | Yes |
| **Restrict file listing** | Yes (recommended for security) |
| **Space name** | `dibgifts-uploads` |
| **Project** | Same as other resources |

#### 3. Create the Space

Click **Create a Space**

Your Space will be available at:
- **Origin:** `https://dibgifts-uploads.nyc3.digitaloceanspaces.com`
- **CDN:** `https://dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com`

---

### Option B: Using doctl CLI

```bash
# Create Space with CDN enabled
doctl compute cdn create \
  --origin dibgifts-uploads.nyc3.digitaloceanspaces.com \
  --ttl 3600

# Note: You may need to create the Space via console first
# as doctl doesn't have full Spaces creation support
```

---

## Generate Spaces Access Keys

### 1. Navigate to API Settings

1. Click your profile icon > **API**
2. Or go to: [cloud.digitalocean.com/account/api/spaces](https://cloud.digitalocean.com/account/api/spaces)
3. Scroll down to **Spaces Keys**

### 2. Generate New Key

1. Click **Generate New Key**
2. Enter a name: `dibgifts-app`
3. Click **Generate**

### 3. Save Credentials

You'll see two values:
- **Access Key:** `DO00XXXXXXXXXXXXXXXXXX` (visible)
- **Secret Key:** (shown only once - copy immediately!)

Save these securely:
```
S3_ACCESS_KEY=DO00XXXXXXXXXXXXXXXXXX
S3_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## Configure CORS (Cross-Origin Resource Sharing)

If your app uploads directly from the browser, configure CORS.

### 1. Navigate to Space Settings

1. Click on your Space
2. Go to **Settings** tab
3. Find **CORS Configurations**

### 2. Add CORS Rule

Click **Add** and configure:

```json
{
  "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
  "AllowedHeaders": ["*"],
  "MaxAgeSeconds": 3000
}
```

Or via the UI:
| Setting | Value |
|---------|-------|
| **Origin** | `https://yourdomain.com` |
| **Allowed Methods** | GET, PUT, POST, DELETE, HEAD |
| **Allowed Headers** | `*` |
| **Max Age** | 3000 |

Click **Save**.

Add another rule for local development if needed:
| Origin | `http://localhost:3000` |

---

## Set Up Directory Structure

Create the folder structure for your uploads:

### Using AWS CLI

```bash
# Configure AWS CLI for Spaces
aws configure --profile spaces
# AWS Access Key ID: DO00XXXXXXXXXXXXXXXXXX
# AWS Secret Access Key: your-secret-key
# Default region name: nyc3
# Default output format: json

# Create directories (by uploading empty placeholder files)
echo "" | aws s3 cp - s3://dibgifts-uploads/avatars/.gitkeep --endpoint-url https://nyc3.digitaloceanspaces.com --profile spaces
echo "" | aws s3 cp - s3://dibgifts-uploads/banners/.gitkeep --endpoint-url https://nyc3.digitaloceanspaces.com --profile spaces
echo "" | aws s3 cp - s3://dibgifts-uploads/items/.gitkeep --endpoint-url https://nyc3.digitaloceanspaces.com --profile spaces
```

### Using s3cmd

```bash
# Install s3cmd
brew install s3cmd

# Configure for Spaces
s3cmd --configure
# Access Key: DO00XXXXXXXXXXXXXXXXXX
# Secret Key: your-secret-key
# S3 Endpoint: nyc3.digitaloceanspaces.com
# DNS-style bucket: %(bucket)s.nyc3.digitaloceanspaces.com

# Create directories
s3cmd put /dev/null s3://dibgifts-uploads/avatars/.gitkeep
s3cmd put /dev/null s3://dibgifts-uploads/banners/.gitkeep
s3cmd put /dev/null s3://dibgifts-uploads/items/.gitkeep
```

---

## Environment Variables

Add these to your App Platform configuration:

```bash
# Storage provider
STORAGE_PROVIDER=s3

# Spaces configuration
S3_ENDPOINT=https://nyc3.digitaloceanspaces.com
S3_BUCKET=dibgifts-uploads
S3_ACCESS_KEY=DO00XXXXXXXXXXXXXXXXXX
S3_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
S3_REGION=nyc3

# CDN URL for serving files
CDN_URL=https://dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com
```

---

## Test Upload

### Using AWS CLI

```bash
# Upload a test file
echo "Hello, Spaces!" > test.txt

aws s3 cp test.txt s3://dibgifts-uploads/test.txt \
  --endpoint-url https://nyc3.digitaloceanspaces.com \
  --profile spaces \
  --acl public-read

# Verify via CDN
curl https://dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com/test.txt
# Output: Hello, Spaces!

# Clean up
aws s3 rm s3://dibgifts-uploads/test.txt \
  --endpoint-url https://nyc3.digitaloceanspaces.com \
  --profile spaces
```

### Test from Application

```typescript
// Quick test in your app
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY!,
    secretAccessKey: process.env.S3_SECRET_KEY!,
  },
});

await s3.send(new PutObjectCommand({
  Bucket: process.env.S3_BUCKET,
  Key: 'test.txt',
  Body: 'Hello from the app!',
}));
```

---

## CDN Configuration

### Enable CDN (If Not Already)

1. Go to your Space > **Settings**
2. Click **Enable CDN**
3. Configure:
   - **TTL:** 3600 seconds (1 hour) for general use
   - **Custom domain:** (optional, configure later)

### Custom Domain for CDN (Optional)

To use `cdn.yourdomain.com` instead of `dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com`:

1. In Space settings, click **Add Custom Domain**
2. Enter subdomain: `cdn.yourdomain.com`
3. Add CNAME record in your DNS:
   ```
   Type: CNAME
   Name: cdn
   Value: dibgifts-uploads.nyc3.cdn.digitaloceanspaces.com
   ```
4. Wait for DNS propagation
5. Update `CDN_URL` environment variable

---

## File Access Permissions

### Default: Private

By default, files are private. Access via CDN is still possible with proper configuration.

### Making Files Public

For user-uploaded content that should be publicly accessible:

```typescript
// When uploading
await s3.send(new PutObjectCommand({
  Bucket: process.env.S3_BUCKET,
  Key: 'avatars/user-123.jpg',
  Body: imageBuffer,
  ContentType: 'image/jpeg',
  ACL: 'public-read', // Makes file publicly accessible
}));
```

### Bucket Policy (Alternative)

Apply a bucket policy to make all files in certain directories public:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": [
        "arn:aws:s3:::dibgifts-uploads/avatars/*",
        "arn:aws:s3:::dibgifts-uploads/banners/*",
        "arn:aws:s3:::dibgifts-uploads/items/*"
      ]
    }
  ]
}
```

---

## Cost Monitoring

### Included in $5/month:
- 250 GB storage
- 1 TB outbound transfer

### Overage charges:
- Storage: $0.02/GB per month
- Transfer: $0.01/GB

### Check Usage

1. Go to your Space
2. View **Metrics** tab
3. Monitor storage and bandwidth

---

## Troubleshooting

### "Access Denied"

- Verify access key and secret are correct
- Check the bucket name matches exactly
- Ensure file ACL is set correctly

### "Bucket not found"

- Verify the Space name in your environment variables
- Ensure the endpoint matches your region

### Files Not Loading via CDN

- CDN may take a few minutes to propagate
- Check CORS configuration if loading from browser
- Verify file has `public-read` ACL

### "SignatureDoesNotMatch"

- Secret key may be incorrect
- Check for extra whitespace in environment variables
- Regenerate keys if needed

### Upload Timeout

- Check file size limits in your application
- Large files may need multipart upload

---

## Checklist

- [ ] Space created
- [ ] CDN enabled
- [ ] Access keys generated and saved
- [ ] CORS configured
- [ ] Directory structure created
- [ ] Test upload successful
- [ ] Test CDN access successful
- [ ] Environment variables documented:
  - [ ] `STORAGE_PROVIDER=s3`
  - [ ] `S3_ENDPOINT`
  - [ ] `S3_BUCKET`
  - [ ] `S3_ACCESS_KEY`
  - [ ] `S3_SECRET_KEY`
  - [ ] `S3_REGION`
  - [ ] `CDN_URL`

---

## Next Step

[Step 6: Email Setup (Amazon SES)](06-amazon-ses.md)
