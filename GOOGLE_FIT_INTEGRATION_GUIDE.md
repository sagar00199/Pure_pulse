# PurePulse Google Fit Integration - Setup Guide

## Overview
This integration adds Google Fit health tracking capabilities to PurePulse, allowing users to:
- Connect their Google Fit account
- View heart rate, steps, and calories data
- Sync health metrics to Firebase
- Get health insights and trends
- Access real-time health monitoring

## Project Structure
```
PurePulse_web/
├── backend/                    # Google Fit backend service
│   ├── services/              # Backend services
│   │   └── GoogleFitService.js
│   ├── config/                # Configuration files
│   ├── server.js              # Express server
│   └── package.json          # Backend dependencies
├── src/
│   ├── components/
│   │   └── GoogleFitDashboard.tsx  # Google Fit UI component
│   ├── services/
│   │   ├── GoogleFitFrontendService.js  # Frontend API service
│   │   └── PurePulseHealthService.ts    # Firebase health service
│   └── pages/
│       └── Dashboard.tsx      # Updated with health tab
└── package.json              # Frontend dependencies
```

## Backend Setup

### 1. Install Backend Dependencies
```bash
cd backend
npm install
```

### 2. Configure Google Fit API
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google Fitness API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:3001/auth/google/callback` (development)
   - Your production callback URL

### 3. Environment Configuration
1. Copy `.env.example` to `.env`
2. Fill in your Google API credentials:
```bash
GOOGLE_FIT_CLIENT_ID=your_client_id
GOOGLE_FIT_CLIENT_SECRET=your_client_secret
GOOGLE_FIT_REDIRECT_URI=http://localhost:3001/auth/google/callback
```

### 4. Firebase Configuration
Configure Firebase for storing health data:
```bash
FIREBASE_PROJECT_ID=your_project_id
# Add other Firebase config variables
```

## Frontend Setup

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Update Firebase Configuration
Ensure your Firebase config in `src/firebase/config.ts` includes Firestore rules for health data collections:
- `health_metrics`
- `google_fit_data`
- `user_health_profiles`

## Running the Application

### Development Mode (Both Frontend & Backend)
```bash
npm run full:dev
```

### Individual Services
```bash
# Frontend only
npm run dev

# Backend only  
npm run backend:dev
```

### Production
```bash
# Build frontend
npm run build

# Start backend
npm run backend:start
```

## Features

### Health Metrics Dashboard
- **Heart Rate Monitoring**: Real-time BPM tracking with trend analysis
- **Steps Counter**: Daily step count with activity categorization  
- **Calories Tracking**: Burned calories with daily totals
- **Interactive Charts**: Visual data representation with Recharts
- **Health Insights**: AI-powered recommendations based on data

### Google Fit Integration
- **OAuth Authentication**: Secure Google account connection
- **Real-time Sync**: Automatic data fetching every 5 minutes
- **Data Storage**: Health metrics stored in Firebase
- **WebSocket Updates**: Live data streaming to dashboard
- **Offline Support**: Cached data when service is unavailable

### Dashboard Features
- **Tab Navigation**: Switch between Air Quality and Health Metrics
- **Trend Indicators**: Visual trend arrows (increasing/decreasing/stable)
- **Health Categories**: Automatic categorization (normal/elevated/high)
- **Sync Status**: Real-time connection and sync indicators
- **Error Handling**: User-friendly error messages and retry options

## API Endpoints

### Backend API Routes
```
GET  /health                           # Health check
GET  /api/google-fit/status           # Connection status
GET  /api/google-fit/auth-url         # Get OAuth URL
POST /api/google-fit/callback         # Handle OAuth callback
GET  /api/google-fit/health-data      # Get health metrics
GET  /api/google-fit/recent-data      # Get recent data
POST /api/google-fit/sync-firebase    # Sync to Firebase
POST /api/google-fit/fetch-now        # Manual fetch
GET  /api/purepulse/health-data/:userId  # Get stored data
```

### WebSocket Events
```
connected                    # Connection established
google-fit-connected        # Google Fit authentication success
health-data-update          # New health data available
recent-health-update        # Recent metrics update
firebase-sync-complete      # Data synced to Firebase
real-time-update           # Background sync update
```

## Security Considerations

### API Security
- OAuth 2.0 for Google Fit authentication
- Firebase security rules for health data
- CORS configuration for frontend access
- Rate limiting on API endpoints

### Data Privacy
- Health data encrypted in transit and at rest
- User consent required for Google Fit access
- Data retention policies configurable
- GDPR compliance for EU users

## Troubleshooting

### Common Issues

**Connection Failed**
- Verify Google API credentials
- Check redirect URI configuration
- Ensure Google Fitness API is enabled

**Data Not Syncing**
- Check network connectivity
- Verify Firebase permissions
- Review console logs for errors

**Frontend Errors**
- Ensure backend server is running on port 3001
- Check CORS configuration
- Verify WebSocket connection

### Debug Mode
Enable debug logging:
```bash
LOG_LEVEL=debug npm run backend:dev
```

## Firestore Collections

### health_metrics
```javascript
{
  userId: string,
  type: 'heart_rate' | 'steps' | 'calories',
  value: number,
  timestamp: number,
  date: string,
  source: string,
  category: string,
  createdAt: FirebaseTimestamp
}
```

### google_fit_data
```javascript
{
  userId: string,
  heartRate: Array<HeartRateReading>,
  steps: Array<StepsReading>,
  calories: Array<CaloriesReading>,
  summary: SyncSummary,
  syncedAt: string,
  createdAt: FirebaseTimestamp
}
```

### user_health_profiles
```javascript
{
  userId: string,
  preferences: Object,
  goals: Object,
  updatedAt: string,
  createdAt: FirebaseTimestamp
}
```

## Future Enhancements

### Planned Features
- Blood pressure monitoring
- Sleep tracking integration
- Workout session analysis
- Health goal setting and tracking
- Integration with other fitness apps
- ML-based health predictions
- Doctor/healthcare provider sharing
- Health report generation

### Technical Improvements
- Background sync optimization
- Offline data caching
- Push notifications for health alerts
- Advanced data visualization
- Export functionality (PDF, CSV)
- Multi-device synchronization

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review console logs for errors  
3. Verify API configurations
4. Test with minimal data first
5. Contact development team

## License

This Google Fit integration is part of the PurePulse project and follows the same licensing terms.