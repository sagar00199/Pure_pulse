# Google Fit API Setup Guide

## Step 1: Google Cloud Console Setup

1. **Visit Google Cloud Console**: https://console.cloud.google.com/
2. **Create/Select Project**: Create a new project or select existing one
3. **Enable APIs**:
   - Go to "APIs & Services" → "Library"
   - Search and enable "Google Fitness API"

## Step 2: Create OAuth 2.0 Credentials

1. **Go to Credentials**: "APIs & Services" → "Credentials"
2. **Create OAuth Client**:
   - Click "Create Credentials" → "OAuth 2.0 Client ID"
   - Application type: "Web application"
   - Name: "PurePulse Google Fit Integration"
   
3. **Configure Redirect URIs**:
   - Authorized JavaScript origins: `http://localhost:3001`
   - Authorized redirect URIs: `http://localhost:3001/auth/google/callback`

4. **Download JSON**: Save the client configuration

## Step 3: Update .env File

Replace the placeholder values in `backend/.env`:

```env
GOOGLE_FIT_CLIENT_ID=your_actual_client_id_from_google_cloud
GOOGLE_FIT_CLIENT_SECRET=your_actual_client_secret_from_google_cloud
```

## Step 4: Test the Integration

1. Start backend: `cd backend && npm run dev`
2. Start frontend: `npm run dev` (from main directory)
3. Visit: http://localhost:3000
4. Go to "Health Metrics" tab
5. Click "Connect Google Fit" button

## Expected Flow

1. **Authentication**: Redirects to Google OAuth
2. **Permission Grant**: User grants fitness data access
3. **Token Storage**: System stores access/refresh tokens
4. **Data Fetching**: Retrieves and displays health metrics

## Troubleshooting

- **"No access token available"**: Complete OAuth flow first
- **"Invalid credentials"**: Check CLIENT_ID and CLIENT_SECRET
- **"Redirect URI mismatch"**: Verify redirect URI in Google Cloud Console

## Security Notes

- Keep credentials in `.env` file (never commit to git)
- Use HTTPS in production
- Regularly rotate client secrets
- Review API quotas and limits