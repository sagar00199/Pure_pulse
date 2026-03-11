import { google } from 'googleapis';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class GoogleFitService {
  constructor() {
    console.log('🏥 Initializing Google Fit API Service for PurePulse...');
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_FIT_CLIENT_ID,
      process.env.GOOGLE_FIT_CLIENT_SECRET,
      process.env.GOOGLE_FIT_REDIRECT_URI
    );

    this.fitness = google.fitness({ version: 'v1', auth: this.oauth2Client });
    this.tokensPath = join(__dirname, '../config/google-fit-tokens.json');
    
    // Load existing tokens
    this.loadTokens();
  }

  // Get authorization URL
  getAuthUrl() {
    const scopes = [
      'https://www.googleapis.com/auth/fitness.activity.read',
      'https://www.googleapis.com/auth/fitness.body.read',
      'https://www.googleapis.com/auth/fitness.heart_rate.read',
      'https://www.googleapis.com/auth/fitness.blood_pressure.read',
      'https://www.googleapis.com/auth/fitness.oxygen_saturation.read'
    ];
    
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent'
    });
  }

  // Handle OAuth callback
  async handleCallback(code) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      
      if (!tokens) {
        throw new Error('No tokens received from Google OAuth');
      }
      
      this.oauth2Client.setCredentials(tokens);
      this.saveTokens(tokens);
      
      console.log('✅ Google Fit authentication successful for PurePulse');
      console.log(`🔑 Access token: ${tokens.access_token ? 'Received' : 'Missing'}`);
      console.log(`🔄 Refresh token: ${tokens.refresh_token ? 'Received' : 'Missing'}`);
      
      return tokens;
    } catch (error) {
      console.error('❌ OAuth callback error:', error.message);
      throw new Error(`Authentication failed: ${error.message}`);
    }
  }

  // Load tokens from file
  loadTokens() {
    try {
      if (existsSync(this.tokensPath)) {
        const tokens = JSON.parse(readFileSync(this.tokensPath, 'utf8'));
        this.oauth2Client.setCredentials(tokens);
        
        this.oauth2Client.on('tokens', (tokens) => {
          if (tokens.refresh_token) {
            console.log('🔄 Refresh token updated');
            this.saveTokens(tokens);
          }
        });
        
        console.log('✅ Loaded existing Google Fit tokens for PurePulse');
        return true;
      }
    } catch (error) {
      console.log('⚠️ No valid Google Fit tokens found:', error.message);
    }
    return false;
  }

  // Save tokens to file
  saveTokens(tokens) {
    // Ensure config directory exists
    const configDir = dirname(this.tokensPath);
    if (!existsSync(configDir)) {
      const fs = require('fs');
      fs.mkdirSync(configDir, { recursive: true });
    }
    
    writeFileSync(this.tokensPath, JSON.stringify(tokens, null, 2));
    console.log('💾 Google Fit tokens saved for PurePulse');
  }

  // Check if authenticated
  async isAuthenticated() {
    const credentials = this.oauth2Client.credentials;
    if (!credentials || !credentials.access_token) {
      console.log('❌ No access token available');
      return false;
    }
    
    // Check if token is expired
    if (credentials.expiry_date && credentials.expiry_date <= Date.now()) {
      console.log('⚠️ Access token expired, attempting refresh...');
      try {
        if (credentials.refresh_token) {
          const { credentials: newCredentials } = await this.oauth2Client.refreshAccessToken();
          this.oauth2Client.setCredentials(newCredentials);
          this.saveTokens(newCredentials);
          console.log('✅ Token refreshed successfully');
          return true;
        } else {
          console.log('❌ No refresh token available - re-authentication required');
          return false;
        }
      } catch (error) {
        console.error('❌ Token refresh failed:', error.message);
        return false;
      }
    }
    
    return true;
  }

  // Get heart rate data
  async getHeartRateData(days = 7) {
    try {
      const isAuth = await this.isAuthenticated();
      if (!isAuth) {
        throw new Error('Authentication failed - please re-authenticate with Google Fit');
      }

      const endTime = Date.now();
      const startTime = endTime - (days * 24 * 60 * 60 * 1000);

      console.log('❤️ Fetching heart rate data for PurePulse...');
      
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.heart_rate.bpm'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 3600000 // 1 hour buckets
          }
        }
      });

      const heartRateData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  heartRateData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    heartRate: Math.round(point.value[0].fpVal || point.value[0].intVal),
                    source: dataset.dataSourceId,
                    date: new Date(parseInt(point.startTimeNanos) / 1000000).toISOString()
                  });
                }
              });
            }
          });
        }
      });

      console.log(`📊 Found ${heartRateData.length} heart rate readings for PurePulse`);
      return heartRateData;
    } catch (error) {
      console.error('❌ Error fetching heart rate for PurePulse:', error.message);
      return [];
    }
  }

  // Get steps data
  async getStepsData(days = 7) {
    try {
      const isAuth = await this.isAuthenticated();
      if (!isAuth) {
        throw new Error('Authentication failed - please re-authenticate with Google Fit');
      }

      const endTime = Date.now();
      const startTime = endTime - (days * 24 * 60 * 60 * 1000);

      console.log('👣 Fetching steps data for PurePulse...');
      
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.step_count.delta'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 86400000 // Daily buckets
          }
        }
      });

      const stepsData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  stepsData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    steps: Math.round(point.value[0].intVal || 0),
                    source: dataset.dataSourceId,
                    date: new Date(parseInt(point.startTimeNanos) / 1000000).toISOString()
                  });
                }
              });
            }
          });
        }
      });

      console.log(`📊 Found ${stepsData.length} steps readings for PurePulse`);
      return stepsData;
    } catch (error) {
      console.error('❌ Error fetching steps for PurePulse:', error.message);
      return [];
    }
  }

  // Get calories data
  async getCaloriesData(days = 7) {
    try {
      const isAuth = await this.isAuthenticated();
      if (!isAuth) {
        throw new Error('Authentication failed - please re-authenticate with Google Fit');
      }

      const endTime = Date.now();
      const startTime = endTime - (days * 24 * 60 * 60 * 1000);

      console.log('🔥 Fetching calories data for PurePulse...');
      
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.calories.expended'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 86400000 // Daily buckets
          }
        }
      });

      const caloriesData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  caloriesData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    calories: Math.round(point.value[0].fpVal || 0),
                    source: dataset.dataSourceId,
                    date: new Date(parseInt(point.startTimeNanos) / 1000000).toISOString()
                  });
                }
              });
            }
          });
        }
      });

      console.log(`📊 Found ${caloriesData.length} calories readings for PurePulse`);
      return caloriesData;
    } catch (error) {
      console.error('❌ Error fetching calories for PurePulse:', error.message);
      return [];
    }
  }

  // Get all health metrics for PurePulse dashboard
  async getAllHealthMetrics(days = 7) {
    console.log(`🏥 Fetching all health metrics for PurePulse dashboard (${days} days)...`);
    
    const healthData = {
      heartRate: await this.getHeartRateData(days),
      steps: await this.getStepsData(days),
      calories: await this.getCaloriesData(days),
    };

    const totalMetrics = Object.values(healthData).reduce((sum, data) => sum + data.length, 0);
    
    console.log('📊 PUREPULSE HEALTH METRICS SUMMARY:');
    console.log(`   - Heart Rate: ${healthData.heartRate.length} readings`);
    console.log(`   - Steps: ${healthData.steps.length} readings`);
    console.log(`   - Calories: ${healthData.calories.length} readings`);
    console.log(`   - TOTAL: ${totalMetrics} health metrics for PurePulse`);

    return {
      ...healthData,
      summary: {
        totalMetrics,
        dataSource: 'GOOGLE_FIT_API_PUREPULSE',
        fetchTimestamp: new Date().toISOString(),
        daysRequested: days,
        metricsAvailable: Object.keys(healthData).filter(key => healthData[key].length > 0)
      }
    };
  }

  // Get recent health data (for real-time updates)
  async getRecentHealthMetrics(minutes = 60) {
    console.log(`⚡ Fetching recent health metrics for PurePulse (${minutes} minutes)...`);
    
    const endTime = Date.now();
    const startTime = endTime - (minutes * 60 * 1000);
    
    const healthData = {
      heartRate: await this.getHeartRateDataByTime(startTime, endTime),
      steps: await this.getStepsDataByTime(startTime, endTime),
      calories: await this.getCaloriesDataByTime(startTime, endTime),
    };

    const totalMetrics = Object.values(healthData).reduce((sum, data) => sum + data.length, 0);
    
    console.log('⚡ PUREPULSE RECENT METRICS SUMMARY:');
    console.log(`   - Heart Rate: ${healthData.heartRate.length} readings`);
    console.log(`   - Steps: ${healthData.steps.length} readings`);
    console.log(`   - Calories: ${healthData.calories.length} readings`);
    console.log(`   - TOTAL: ${totalMetrics} recent metrics for PurePulse`);

    return {
      ...healthData,
      summary: {
        totalMetrics,
        dataSource: 'GOOGLE_FIT_API_PUREPULSE_RECENT',
        fetchTimestamp: new Date().toISOString(),
        minutesRequested: minutes,
        metricsAvailable: Object.keys(healthData).filter(key => healthData[key].length > 0)
      }
    };
  }

  // Helper method for time-based heart rate data
  async getHeartRateDataByTime(startTime, endTime) {
    try {
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.heart_rate.bpm'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 300000 // 5-minute buckets for recent data
          }
        }
      });

      const heartRateData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  heartRateData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    heartRate: Math.round(point.value[0].fpVal || point.value[0].intVal),
                    source: dataset.dataSourceId
                  });
                }
              });
            }
          });
        }
      });

      return heartRateData;
    } catch (error) {
      console.error('❌ Error fetching heart rate by time:', error.message);
      return [];
    }
  }

  // Helper method for time-based steps data
  async getStepsDataByTime(startTime, endTime) {
    try {
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.step_count.delta'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 300000 // 5-minute buckets
          }
        }
      });

      const stepsData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  stepsData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    steps: Math.round(point.value[0].intVal || 0),
                    source: dataset.dataSourceId
                  });
                }
              });
            }
          });
        }
      });

      return stepsData;
    } catch (error) {
      console.error('❌ Error fetching steps by time:', error.message);
      return [];
    }
  }

  // Helper method for time-based calories data
  async getCaloriesDataByTime(startTime, endTime) {
    try {
      const response = await this.fitness.users.dataset.aggregate({
        userId: 'me',
        requestBody: {
          aggregateBy: [{
            dataTypeName: 'com.google.calories.expended'
          }],
          startTimeMillis: startTime.toString(),
          endTimeMillis: endTime.toString(),
          bucketByTime: {
            durationMillis: 300000 // 5-minute buckets
          }
        }
      });

      const caloriesData = [];
      const buckets = response.data.bucket || [];
      
      buckets.forEach(bucket => {
        if (bucket.dataset && bucket.dataset.length > 0) {
          bucket.dataset.forEach(dataset => {
            if (dataset.point && dataset.point.length > 0) {
              dataset.point.forEach(point => {
                if (point.value && point.value.length > 0) {
                  caloriesData.push({
                    timestamp: parseInt(point.startTimeNanos) / 1000000,
                    calories: Math.round(point.value[0].fpVal || 0),
                    source: dataset.dataSourceId
                  });
                }
              });
            }
          });
        }
      });

      return caloriesData;
    } catch (error) {
      console.error('❌ Error fetching calories by time:', error.message);
      return [];
    }
  }
}

export default GoogleFitService;