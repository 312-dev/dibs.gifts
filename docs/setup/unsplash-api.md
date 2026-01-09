# Unsplash API Setup

This project integrates with Unsplash to provide a searchable library of high-quality banner images for groups, events, and profiles.

## Getting Your Unsplash API Key

1. **Create an Unsplash Account**
   - Go to [https://unsplash.com/join](https://unsplash.com/join)
   - Sign up for a free account

2. **Register as a Developer**
   - Visit [https://unsplash.com/developers](https://unsplash.com/developers)
   - Click "Register as a developer"

3. **Create a New Application**
   - Go to [https://unsplash.com/oauth/applications](https://unsplash.com/oauth/applications)
   - Click "New Application"
   - Accept the API Use and Guidelines
   - Fill in the application details:
     - **Application name**: Adams Family Wishlist (or your preferred name)
     - **Description**: A wishlist app for families and groups
   - Click "Create application"

4. **Get Your Access Key**
   - On your application page, you'll see your **Access Key**
   - Copy this key

5. **Add to Environment Variables**
   - Open `app/.env` (create it if it doesn't exist by copying `app/.env.example`)
   - Add the following line:
     ```
     NEXT_PUBLIC_UNSPLASH_ACCESS_KEY=your-access-key-here
     ```
   - Replace `your-access-key-here` with the Access Key you copied

6. **Restart the Development Server**
   - Stop the development server (Ctrl+C)
   - Run `cd app && npm run dev` to restart

## API Limits

**Free Tier (Demo Mode)**:
- 50 requests per hour
- Perfect for development and testing
- Sufficient for most small to medium-sized applications

**Production**:
- For production use with higher traffic, you can apply for Production status
- Production apps get 5,000 requests per hour
- [Apply for Production](https://unsplash.com/documentation#creating-a-developer-account)

## Testing the Integration

Once configured, you can test the Unsplash integration by:

1. Navigate to a group page as an admin
2. Hover over the banner area (or gradient placeholder)
3. Click the edit button
4. You'll see a "Select Banner" modal with two tabs:
   - **Unsplash**: Search for professional images
   - **Upload**: Upload your own custom banner

## Troubleshooting

**No images showing when searching:**
- Check that your API key is correctly set in `.env`
- Ensure you've restarted the development server after adding the key
- Check the browser console for error messages
- Verify your Unsplash app is active (not suspended)

**401 Unauthorized errors:**
- Double-check that the API key is correct
- Make sure there are no extra spaces in the `.env` file
- The key should be prefixed with `NEXT_PUBLIC_` to make it accessible in the browser

**Rate limit exceeded:**
- You've hit the 50 requests/hour limit in demo mode
- Wait an hour for the limit to reset
- Consider applying for Production status if needed

## Attribution

Per Unsplash's API guidelines, photo credits are automatically displayed in the banner selector showing the photographer's name. This attribution is required when using Unsplash images.
