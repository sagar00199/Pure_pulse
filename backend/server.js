import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import GoogleFitService from './services/GoogleFitService.js';
import FirebaseHealthDataService from './services/FirebaseHealthDataService.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});
const PORT = process.env.GOOGLE_FIT_PORT || 3001;

// Initialize services
const googleFit = new GoogleFitService();
const firebaseHealth = new FirebaseHealthDataService();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('🔌 PurePulse Google Fit client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('🔌 PurePulse client disconnected:', socket.id);
  });
  
  socket.emit('connected', {
    message: 'Connected to PurePulse Google Fit service',
    timestamp: new Date().toISOString()
  });
});

console.log('🏥 PurePulse Google Fit Backend Starting...');

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'PurePulse Google Fit Backend',
    timestamp: new Date().toISOString() 
  });
});

// Configuration check (for debugging)
app.get('/api/config-check', (req, res) => {
  const config = {
    hasClientId: !!process.env.GOOGLE_FIT_CLIENT_ID && process.env.GOOGLE_FIT_CLIENT_ID !== 'your_google_client_id_here',
    hasClientSecret: !!process.env.GOOGLE_FIT_CLIENT_SECRET && process.env.GOOGLE_FIT_CLIENT_SECRET !== 'your_google_client_secret_here',
    redirectUri: process.env.GOOGLE_FIT_REDIRECT_URI,
    port: PORT,
    nodeEnv: process.env.NODE_ENV
  };
  
  const setupComplete = config.hasClientId && config.hasClientSecret;
  
  res.json({
    setupComplete,
    configuration: config,
    nextSteps: setupComplete ? 
      ['Configuration looks good! Try connecting Google Fit.'] : 
      ['Update GOOGLE_FIT_CLIENT_ID and GOOGLE_FIT_CLIENT_SECRET in .env file', 'Restart the backend server']
  });
});

// Get Google Fit connection status
app.get('/api/google-fit/status', async (req, res) => {
  try {
    const isConnected = await googleFit.isAuthenticated();
    res.json({ connected: isConnected });
  } catch (error) {
    console.error('❌ Status check error:', error);
    res.json({ connected: false, error: error.message });
  }
});

// Get Google Fit authorization URL
app.get('/api/google-fit/auth-url', (req, res) => {
  try {
    const authUrl = googleFit.getAuthUrl();
    res.json({ authUrl });
  } catch (error) {
    console.error('❌ Auth URL error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Handle OAuth callback (GET route - what Google actually sends)
app.get('/auth/google/callback', async (req, res) => {
  try {
    const { code, error } = req.query;
    
    if (error) {
      console.error('❌ OAuth error:', error);
      return res.redirect(`http://localhost:3000/?error=${encodeURIComponent(error)}`);
    }
    
    if (!code) {
      return res.redirect('http://localhost:3000/?error=no_authorization_code');
    }

    const tokens = await googleFit.handleCallback(code);
    
    // Store connection status in Firebase (use a default user ID for now)
    const userId = 'user_' + Date.now(); // TODO: Get actual user ID from authentication
    await firebaseHealth.updateConnectionStatus(userId, true, tokens);
    
    // Fetch and store initial health data
    try {
      const healthData = await googleFit.getAllHealthMetrics(7);
      await firebaseHealth.storeHealthMetrics(userId, healthData);
      console.log('✅ Initial health data stored in Firebase');
    } catch (dataError) {
      console.error('⚠️ Error storing initial health data:', dataError);
    }
    
    // Emit connection success to all clients
    io.emit('google-fit-connected', {
      message: 'Google Fit connected successfully to PurePulse',
      timestamp: new Date().toISOString(),
      userId: userId,
      stored: true
    });
    
    // Redirect back to frontend with success
    res.redirect('http://localhost:3000/?google_fit=connected&user_id=' + userId);
  } catch (error) {
    console.error('❌ Callback error:', error);
    res.redirect(`http://localhost:3000/?error=${encodeURIComponent(error.message)}`);
  }
});

// Handle OAuth callback (POST route - for API calls)
app.post('/api/google-fit/callback', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    const tokens = await googleFit.handleCallback(code);
    
    // Emit connection success to all clients
    io.emit('google-fit-connected', {
      message: 'Google Fit connected successfully to PurePulse',
      timestamp: new Date().toISOString()
    });
    
    res.json({ success: true, tokens });
  } catch (error) {
    console.error('❌ Callback error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get health data
app.get('/api/google-fit/health-data', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const userId = req.query.user_id || 'default_user'; // TODO: Get from auth
    
    // Fetch fresh data from Google Fit
    const healthData = await googleFit.getAllHealthMetrics(days);
    
    // Store in Firebase
    await firebaseHealth.storeHealthMetrics(userId, healthData);
    console.log(`✅ Health data stored in Firebase: ${healthData.summary.totalMetrics} metrics`);
    
    // Emit health data to all connected clients
    io.emit('health-data-update', {
      data: healthData,
      timestamp: new Date().toISOString(),
      stored: true,
      userId: userId
    });
    
    res.json({
      success: true,
      data: healthData,
      stored: true,
      message: 'Health data fetched and stored in Firebase'
    });
  } catch (error) {
    console.error('❌ Health data error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get recent health data
app.get('/api/google-fit/recent-data', async (req, res) => {
  try {
    const minutes = parseInt(req.query.minutes) || 60;
    const recentData = await googleFit.getRecentHealthMetrics(minutes);
    
    // Emit recent data to all connected clients
    io.emit('recent-health-update', {
      data: recentData,
      timestamp: new Date().toISOString()
    });
    
    res.json(recentData);
  } catch (error) {
    console.error('❌ Recent data error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Sync data to Firebase (PurePulse integration)
app.post('/api/google-fit/sync-firebase', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'User ID required' });
    }

    // Get health data from Google Fit
    const healthData = await googleFit.getAllHealthMetrics(7);
    
    // Store in Firebase with proper indexing
    await firebaseHealth.storeHealthMetrics(userId, healthData);
    console.log(`✅ Firebase sync completed for user: ${userId}`);
    console.log(`📊 Health metrics synced: ${healthData.summary.totalMetrics}`);
    
    // Update connection status
    await firebaseHealth.updateConnectionStatus(userId, true);
    
    // Emit sync success to all clients
    io.emit('firebase-sync-complete', {
      userId,
      metrics: healthData.summary.totalMetrics,
      timestamp: new Date().toISOString(),
      stored: true
    });
    
    res.json({ 
      success: true, 
      stored: true,
      metrics: healthData.summary.totalMetrics,
      message: 'Health data successfully synced to Firebase',
      data: healthData
    });
  } catch (error) {
    console.error('❌ Firebase sync error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Manual data fetch and broadcast
app.post('/api/google-fit/fetch-now', async (req, res) => {
  try {
    console.log('🔄 Manual fetch triggered for PurePulse');
    
    const recentData = await googleFit.getRecentHealthMetrics(30);
    
    // Broadcast to all connected clients
    io.emit('manual-fetch-complete', {
      data: recentData,
      timestamp: new Date().toISOString()
    });
    
    res.json({ 
      success: true, 
      metrics: recentData.summary.totalMetrics,
      message: 'Manual fetch completed for PurePulse'
    });
  } catch (error) {
    console.error('❌ Manual fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get stored health data from Firebase
app.get('/api/purepulse/health-data/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const days = parseInt(req.query.days) || 7;
    
    // Get stored data from Firebase
    const storedData = await firebaseHealth.getStoredHealthMetrics(userId, days);
    
    // If no stored data, fetch fresh from Google Fit and store
    if (storedData.length === 0) {
      console.log('📊 No stored data found, fetching fresh data...');
      const healthData = await googleFit.getAllHealthMetrics(days);
      await firebaseHealth.storeHealthMetrics(userId, healthData);
      
      res.json({ 
        data: healthData, 
        source: 'Google Fit Fresh',
        stored: true,
        message: 'Fresh data fetched and stored in Firebase'
      });
    } else {
      res.json({ 
        data: storedData, 
        source: 'Firebase Stored',
        count: storedData.length,
        message: 'Data retrieved from Firebase storage'
      });
    }
  } catch (error) {
    console.error('❌ PurePulse data error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Store realtime health metric
app.post('/api/firebase/realtime-metric', async (req, res) => {
  try {
    const { userId, metricType, value, timestamp } = req.body;
    
    if (!userId || !metricType || value === undefined) {
      return res.status(400).json({ error: 'userId, metricType, and value are required' });
    }
    
    const result = await firebaseHealth.storeRealtimeMetrics(
      userId, 
      metricType, 
      value, 
      timestamp || new Date().toISOString()
    );
    
    // Emit realtime update to connected clients
    io.emit('realtime-metric-update', {
      userId,
      metricType,
      value,
      timestamp: timestamp || new Date().toISOString()
    });
    
    res.json({ 
      success: true, 
      stored: true,
      docId: result.docId,
      message: `Realtime ${metricType} metric stored successfully`
    });
  } catch (error) {
    console.error('❌ Realtime metric storage error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get realtime metrics from Firebase
app.get('/api/firebase/realtime-metrics/:userId/:metricType', async (req, res) => {
  try {
    const { userId, metricType } = req.params;
    const hours = parseInt(req.query.hours) || 24;
    
    const realtimeData = await firebaseHealth.getRealtimeMetrics(userId, metricType, hours);
    
    res.json({
      success: true,
      data: realtimeData,
      count: realtimeData.length,
      metricType: metricType,
      timeframe: `${hours} hours`,
      message: 'Realtime metrics retrieved from Firebase'
    });
  } catch (error) {
    console.error('❌ Realtime metrics retrieval error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user health profile (placeholder)
app.get('/api/purepulse/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Placeholder response
    res.json({ 
      success: false, 
      message: 'Health profile storage not yet implemented',
      userId 
    });
  } catch (error) {
    console.error('❌ Profile error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Store user health profile (placeholder)
app.post('/api/purepulse/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const profile = req.body;
    
    // Placeholder response
    console.log(`📝 Profile data received for user ${userId}:`, profile);
    
    res.json({ 
      success: false, 
      message: 'Health profile storage not yet implemented',
      userId 
    });
  } catch (error) {
    console.error('❌ Profile store error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Real-time data fetching (can be called periodically)
setInterval(async () => {
  try {
    const isAuth = await googleFit.isAuthenticated();
    if (isAuth) {
      const recentData = await googleFit.getRecentHealthMetrics(15);
      
      if (recentData.summary.totalMetrics > 0) {
        console.log(`🔄 Background sync: ${recentData.summary.totalMetrics} new metrics`);
        
        // Broadcast to all connected clients
        io.emit('real-time-update', {
          data: recentData,
          timestamp: new Date().toISOString()
        });
      }
    }
  } catch (error) {
    console.error('❌ Background sync error:', error);
  }
}, 5 * 60 * 1000); // Every 5 minutes

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Server error:', error);
  res.status(500).json({ 
    error: 'Internal server error', 
    message: error.message 
  });
});

// Start server
httpServer.listen(PORT, () => {
  console.log(`🚀 PurePulse Google Fit Backend running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
});

export default app;