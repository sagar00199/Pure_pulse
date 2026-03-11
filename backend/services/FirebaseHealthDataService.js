import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FirebaseHealthDataService {
  constructor() {
    this.initializeFirebase();
    this.db = admin.firestore();
    console.log('🔥 Firebase Health Data Service initialized for PurePulse');
  }

  initializeFirebase() {
    try {
      // Read service account key
      const serviceAccount = JSON.parse(
        readFileSync(
          path.join(__dirname, '../config/firebase-service-account.json'),
          'utf8'
        )
      );

      // Initialize Firebase Admin SDK
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          projectId: serviceAccount.project_id
        });
      }

      console.log('✅ Firebase Admin SDK initialized successfully');
    } catch (error) {
      console.error('❌ Firebase initialization error:', error);
      throw error;
    }
  }

  // Store Google Fit health metrics in Firestore
  async storeHealthMetrics(userId, healthData) {
    try {
      const timestamp = admin.firestore.Timestamp.now();
      const dateKey = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // Prepare structured health data
      const healthDoc = {
        userId: userId,
        date: dateKey,
        timestamp: timestamp,
        source: 'google-fit',
        metrics: {
          heartRate: {
            current: healthData.heartRate?.current || 0,
            average: healthData.heartRate?.average || 0,
            min: healthData.heartRate?.min || 0,
            max: healthData.heartRate?.max || 0,
            data: healthData.heartRate?.data || []
          },
          steps: {
            total: healthData.steps?.total || 0,
            data: healthData.steps?.data || []
          },
          calories: {
            total: healthData.calories?.total || 0,
            active: healthData.calories?.active || 0,
            basal: healthData.calories?.basal || 0,
            data: healthData.calories?.data || []
          },
          distance: {
            total: healthData.distance?.total || 0,
            data: healthData.distance?.data || []
          },
          sleep: {
            duration: healthData.sleep?.duration || 0,
            quality: healthData.sleep?.quality || 0,
            data: healthData.sleep?.data || []
          }
        },
        summary: {
          totalMetrics: healthData.summary?.totalMetrics || 0,
          lastSync: timestamp,
          dataPoints: healthData.summary?.dataPoints || 0
        }
      };

      // Store in Firestore with proper indexing
      const docRef = await this.db
        .collection('users')
        .doc(userId)
        .collection('healthMetrics')
        .doc(dateKey)
        .set(healthDoc, { merge: true });

      console.log(`✅ Health metrics stored for user ${userId} on ${dateKey}`);
      return { success: true, docId: dateKey, timestamp };

    } catch (error) {
      console.error('❌ Error storing health metrics:', error);
      throw error;
    }
  }

  // Store individual health data points for real-time tracking
  async storeRealtimeMetrics(userId, metricType, value, timestamp) {
    try {
      const firestoreTimestamp = admin.firestore.Timestamp.fromDate(new Date(timestamp));
      
      const realtimeDoc = {
        userId: userId,
        metricType: metricType, // 'heartRate', 'steps', 'calories', etc.
        value: value,
        timestamp: firestoreTimestamp,
        source: 'google-fit',
        createdAt: admin.firestore.Timestamp.now()
      };

      // Store in realtime collection for live updates
      const docRef = await this.db
        .collection('users')
        .doc(userId)
        .collection('realtimeMetrics')
        .add(realtimeDoc);

      console.log(`✅ Realtime ${metricType} data stored: ${value}`);
      return { success: true, docId: docRef.id };

    } catch (error) {
      console.error(`❌ Error storing realtime ${metricType}:`, error);
      throw error;
    }
  }

  // Get stored health metrics for a user
  async getStoredHealthMetrics(userId, days = 7) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      const snapshot = await this.db
        .collection('users')
        .doc(userId)
        .collection('healthMetrics')
        .where('timestamp', '>=', admin.firestore.Timestamp.fromDate(startDate))
        .where('timestamp', '<=', admin.firestore.Timestamp.fromDate(endDate))
        .orderBy('timestamp', 'desc')
        .get();

      const healthData = [];
      snapshot.forEach(doc => {
        healthData.push({
          id: doc.id,
          ...doc.data()
        });
      });

      console.log(`✅ Retrieved ${healthData.length} health metric records for user ${userId}`);
      return healthData;

    } catch (error) {
      console.error('❌ Error retrieving stored health metrics:', error);
      throw error;
    }
  }

  // Get realtime metrics for a specific metric type
  async getRealtimeMetrics(userId, metricType, hours = 24) {
    try {
      const endTime = new Date();
      const startTime = new Date();
      startTime.setHours(endTime.getHours() - hours);

      const snapshot = await this.db
        .collection('users')
        .doc(userId)
        .collection('realtimeMetrics')
        .where('metricType', '==', metricType)
        .where('timestamp', '>=', admin.firestore.Timestamp.fromDate(startTime))
        .where('timestamp', '<=', admin.firestore.Timestamp.fromDate(endTime))
        .orderBy('timestamp', 'desc')
        .limit(100) // Limit to last 100 data points
        .get();

      const realtimeData = [];
      snapshot.forEach(doc => {
        realtimeData.push({
          id: doc.id,
          ...doc.data()
        });
      });

      console.log(`✅ Retrieved ${realtimeData.length} realtime ${metricType} records`);
      return realtimeData;

    } catch (error) {
      console.error(`❌ Error retrieving realtime ${metricType}:`, error);
      throw error;
    }
  }

  // Store user's Google Fit connection status
  async updateConnectionStatus(userId, isConnected, tokens = null) {
    try {
      const connectionDoc = {
        userId: userId,
        isConnected: isConnected,
        lastConnected: admin.firestore.Timestamp.now(),
        source: 'google-fit'
      };

      if (tokens) {
        connectionDoc.tokenInfo = {
          hasAccessToken: !!tokens.access_token,
          hasRefreshToken: !!tokens.refresh_token,
          tokenType: tokens.token_type || 'Bearer',
          expiryDate: tokens.expiry_date ? admin.firestore.Timestamp.fromMillis(tokens.expiry_date) : null
        };
      }

      await this.db
        .collection('users')
        .doc(userId)
        .collection('connections')
        .doc('google-fit')
        .set(connectionDoc, { merge: true });

      console.log(`✅ Google Fit connection status updated for user ${userId}: ${isConnected}`);
      return { success: true };

    } catch (error) {
      console.error('❌ Error updating connection status:', error);
      throw error;
    }
  }

  // Create health data indexes (run once for setup)
  async createIndexes() {
    try {
      // Note: Firestore indexes are usually created via Firebase Console
      // This is for reference on what indexes are recommended
      console.log('📋 Recommended Firestore indexes for health data:');
      console.log('1. users/{userId}/healthMetrics: timestamp (desc), source (asc)');
      console.log('2. users/{userId}/realtimeMetrics: metricType (asc), timestamp (desc)');
      console.log('3. users/{userId}/realtimeMetrics: timestamp (desc), metricType (asc)');
      
      return { success: true, message: 'Indexes info logged - create in Firebase Console' };
    } catch (error) {
      console.error('❌ Error with indexes:', error);
      throw error;
    }
  }
}

export default FirebaseHealthDataService;