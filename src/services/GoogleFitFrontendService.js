// Google Fit Frontend Service for PurePulse
class GoogleFitFrontendService {
  constructor() {
    this.baseUrl = 'http://localhost:3001'; // Backend server URL
    console.log('🏥 Initializing Google Fit Frontend Service for PurePulse...');
  }

  // Check if Google Fit is connected
  async isConnected() {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/status`);
      const data = await response.json();
      return data.connected;
    } catch (error) {
      console.error('❌ Error checking Google Fit connection:', error);
      return false;
    }
  }

  // Get authorization URL
  async getAuthUrl() {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/auth-url`);
      const data = await response.json();
      return data.authUrl;
    } catch (error) {
      console.error('❌ Error getting auth URL:', error);
      throw error;
    }
  }

  // Handle OAuth callback
  async handleCallback(code) {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/callback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error handling callback:', error);
      throw error;
    }
  }

  // Check URL parameters for OAuth redirect results
  checkUrlForAuthResult() {
    const urlParams = new URLSearchParams(window.location.search);
    const error = urlParams.get('error');
    const success = urlParams.get('google_fit');
    
    if (error) {
      console.error('❌ Google Fit authentication error:', error);
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return { success: false, error };
    }
    
    if (success === 'connected') {
      console.log('✅ Google Fit authentication successful!');
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return { success: true };
    }
    
    return null;
  }

  // Get health metrics
  async getHealthMetrics(days = 7) {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/health-data?days=${days}`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching health metrics:', error);
      return {
        heartRate: [],
        steps: [],
        calories: [],
        summary: {
          totalMetrics: 0,
          error: error.message
        }
      };
    }
  }

  // Get recent health metrics (for real-time updates)
  async getRecentHealthMetrics(minutes = 60) {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/recent-data?minutes=${minutes}`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching recent health metrics:', error);
      return {
        heartRate: [],
        steps: [],
        calories: [],
        summary: {
          totalMetrics: 0,
          error: error.message
        }
      };
    }
  }

  // Sync data to Firebase
  async syncToFirebase(userId) {
    try {
      const response = await fetch(`${this.baseUrl}/api/google-fit/sync-firebase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error syncing to Firebase:', error);
      return { success: false, error: error.message };
    }
  }

  // Format data for dashboard display
  formatHealthDataForDashboard(healthData) {
    const formatData = (dataArray, valueKey) => {
      if (!dataArray || dataArray.length === 0) return [];
      
      return dataArray.slice(0, 24).map(item => ({
        time: new Date(item.timestamp).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        value: item[valueKey],
        timestamp: item.timestamp
      }));
    };

    return {
      heartRate: {
        current: healthData.heartRate?.[0]?.heartRate || 0,
        data: formatData(healthData.heartRate, 'heartRate'),
        trend: this.calculateTrend(healthData.heartRate?.slice(0, 10) || [], 'heartRate')
      },
      steps: {
        total: healthData.steps?.reduce((sum, s) => sum + (s.steps || 0), 0) || 0,
        data: formatData(healthData.steps, 'steps'),
        trend: this.calculateTrend(healthData.steps?.slice(0, 7) || [], 'steps')
      },
      calories: {
        total: healthData.calories?.reduce((sum, c) => sum + (c.calories || 0), 0) || 0,
        data: formatData(healthData.calories, 'calories'),
        trend: this.calculateTrend(healthData.calories?.slice(0, 7) || [], 'calories')
      }
    };
  }

  // Calculate trend (increasing, decreasing, stable)
  calculateTrend(data, valueKey) {
    if (data.length < 2) return 'stable';
    
    const recent = data.slice(0, Math.min(3, data.length)).map(d => d[valueKey]);
    const older = data.slice(Math.min(3, data.length), Math.min(6, data.length)).map(d => d[valueKey]);
    
    if (recent.length === 0 || older.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    
    if (olderAvg === 0) return 'stable';
    
    const difference = ((recentAvg - olderAvg) / olderAvg) * 100;
    
    if (difference > 5) return 'increasing';
    if (difference < -5) return 'decreasing';
    return 'stable';
  }

  // Get health insights based on data
  getHealthInsights(healthData) {
    const insights = [];

    // Heart Rate Insights
    if (healthData.heartRate?.length > 0) {
      const avgHeartRate = healthData.heartRate.reduce((sum, hr) => sum + hr.heartRate, 0) / healthData.heartRate.length;
      
      if (avgHeartRate < 60) {
        insights.push({
          type: 'heart_rate',
          level: 'info',
          message: 'Your heart rate is below normal range. Consider consulting with a healthcare provider.',
          value: Math.round(avgHeartRate)
        });
      } else if (avgHeartRate > 100) {
        insights.push({
          type: 'heart_rate',
          level: 'warning',
          message: 'Your heart rate is elevated. Consider rest and stress management.',
          value: Math.round(avgHeartRate)
        });
      } else {
        insights.push({
          type: 'heart_rate',
          level: 'success',
          message: 'Your heart rate is in the normal range.',
          value: Math.round(avgHeartRate)
        });
      }
    }

    // Steps Insights
    if (healthData.steps?.length > 0) {
      const totalSteps = healthData.steps.reduce((sum, s) => sum + s.steps, 0);
      
      if (totalSteps < 5000) {
        insights.push({
          type: 'steps',
          level: 'warning',
          message: 'Try to increase your daily activity. Aim for at least 10,000 steps per day.',
          value: totalSteps
        });
      } else if (totalSteps >= 10000) {
        insights.push({
          type: 'steps',
          level: 'success',
          message: 'Great job! You\'re meeting the daily step goal.',
          value: totalSteps
        });
      } else {
        insights.push({
          type: 'steps',
          level: 'info',
          message: 'You\'re making progress towards your daily step goal.',
          value: totalSteps
        });
      }
    }

    return insights;
  }

  // Subscribe to real-time updates (WebSocket connection)
  subscribeToUpdates(callback) {
    try {
      const ws = new WebSocket(`ws://localhost:3001`);
      
      ws.onopen = () => {
        console.log('🔌 Connected to Google Fit real-time updates');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          callback(data);
        } catch (error) {
          console.error('❌ Error parsing WebSocket message:', error);
        }
      };

      ws.onclose = () => {
        console.log('🔌 Disconnected from Google Fit real-time updates');
      };

      ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
      };

      return ws;
    } catch (error) {
      console.error('❌ Error subscribing to updates:', error);
      return null;
    }
  }
}

export default GoogleFitFrontendService;