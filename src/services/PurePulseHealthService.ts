// Firebase Health Data Service for PurePulse
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs, 
  doc, 
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';

interface HealthMetric {
  id: string;
  userId: string;
  type: string;
  value: number;
  timestamp: number;
  date: string;
  source: string;
  category: string;
  createdAt: any;
}

interface HealthReading {
  heartRate?: number;
  steps?: number;
  calories?: number;
  timestamp: number;
  date?: string;
  source?: string;
}

interface HealthData {
  heartRate?: HealthReading[];
  steps?: HealthReading[];
  calories?: HealthReading[];
}

class PurePulseHealthService {
  private collections: {
    healthMetrics: string;
    googleFitData: string;
    userHealthProfiles: string;
  };

  constructor() {
    console.log('🏥 Initializing PurePulse Health Service...');
    
    // Define collection names for health metrics
    this.collections = {
      healthMetrics: 'health_metrics',
      googleFitData: 'google_fit_data',
      userHealthProfiles: 'user_health_profiles'
    };
  }

  // Store Google Fit health data
  async storeGoogleFitData(userId: string, healthData: any) {
    console.log(`💾 Storing Google Fit data for user: ${userId} in PurePulse`);
    
    try {
      const docRef = doc(db, this.collections.googleFitData, `${userId}_${Date.now()}`);
      
      const data = {
        userId,
        ...healthData,
        source: 'google_fit',
        syncedAt: new Date().toISOString(),
        createdAt: serverTimestamp()
      };
      
      await setDoc(docRef, data);
      console.log('✅ Google Fit data stored successfully in PurePulse');
      
      return { success: true, id: docRef.id };
    } catch (error) {
      console.error('❌ Error storing Google Fit data in PurePulse:', error);
      return { success: false, error: String(error) };
    }
  }

  // Store individual health metrics
  async storeHealthMetrics(userId: string, metrics: HealthData) {
    console.log(`📊 Storing health metrics for user: ${userId} in PurePulse`);
    
    const results = [];
    
    try {
      // Store heart rate data
      if (metrics.heartRate && metrics.heartRate.length > 0) {
        for (const reading of metrics.heartRate) {
          if (reading.heartRate) {
            const docRef = await addDoc(collection(db, this.collections.healthMetrics), {
              userId,
              type: 'heart_rate',
              value: reading.heartRate,
              timestamp: reading.timestamp,
              date: reading.date || new Date(reading.timestamp).toISOString(),
              source: reading.source || 'google_fit',
              category: this.categorizeHeartRate(reading.heartRate),
              createdAt: serverTimestamp()
            });
            results.push({ type: 'heart_rate', success: true, id: docRef.id });
          }
        }
      }

      // Store steps data
      if (metrics.steps && metrics.steps.length > 0) {
        for (const reading of metrics.steps) {
          if (reading.steps !== undefined) {
            const docRef = await addDoc(collection(db, this.collections.healthMetrics), {
              userId,
              type: 'steps',
              value: reading.steps,
              timestamp: reading.timestamp,
              date: reading.date || new Date(reading.timestamp).toISOString(),
              source: reading.source || 'google_fit',
              category: this.categorizeSteps(reading.steps),
              estimatedDistance: (reading.steps * 0.0008), // km
              estimatedCalories: (reading.steps * 0.04),
              createdAt: serverTimestamp()
            });
            results.push({ type: 'steps', success: true, id: docRef.id });
          }
        }
      }

      // Store calories data
      if (metrics.calories && metrics.calories.length > 0) {
        for (const reading of metrics.calories) {
          if (reading.calories !== undefined) {
            const docRef = await addDoc(collection(db, this.collections.healthMetrics), {
              userId,
              type: 'calories',
              value: reading.calories,
              timestamp: reading.timestamp,
              date: reading.date || new Date(reading.timestamp).toISOString(),
              source: reading.source || 'google_fit',
              category: this.categorizeCalories(reading.calories),
              createdAt: serverTimestamp()
            });
            results.push({ type: 'calories', success: true, id: docRef.id });
          }
        }
      }

      console.log(`✅ Stored ${results.length} health metrics in PurePulse`);
      return results;
    } catch (error) {
      console.error('❌ Error storing health metrics in PurePulse:', error.message);
      return [];
    }
  }

  // Get user's health metrics
  async getHealthMetrics(userId, days = 7, metricType = null) {
    console.log(`📊 Retrieving health metrics for user: ${userId} from PurePulse`);
    
    try {
      const endTime = Date.now();
      const startTime = endTime - (days * 24 * 60 * 60 * 1000);
      
      let q = query(
        collection(db, this.collections.healthMetrics),
        where('userId', '==', userId),
        where('timestamp', '>=', startTime),
        where('timestamp', '<=', endTime),
        orderBy('timestamp', 'desc'),
        limit(1000)
      );
      
      // Filter by specific metric type if provided
      if (metricType) {
        q = query(
          collection(db, this.collections.healthMetrics),
          where('userId', '==', userId),
          where('type', '==', metricType),
          where('timestamp', '>=', startTime),
          where('timestamp', '<=', endTime),
          orderBy('timestamp', 'desc'),
          limit(500)
        );
      }
      
      const querySnapshot = await getDocs(q);
      const metrics = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      console.log(`✅ Retrieved ${metrics.length} health metrics from PurePulse`);
      
      // Group by type
      const groupedMetrics = {
        heartRate: metrics.filter(m => m.type === 'heart_rate'),
        steps: metrics.filter(m => m.type === 'steps'),
        calories: metrics.filter(m => m.type === 'calories')
      };
      
      return groupedMetrics;
    } catch (error) {
      console.error('❌ Error retrieving health metrics from PurePulse:', error.message);
      return { heartRate: [], steps: [], calories: [] };
    }
  }

  // Get latest Google Fit sync data
  async getLatestGoogleFitData(userId) {
    console.log(`🔄 Retrieving latest Google Fit sync for user: ${userId}`);
    
    try {
      const q = query(
        collection(db, this.collections.googleFitData),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        const latestData = querySnapshot.docs[0].data();
        console.log(`✅ Retrieved latest Google Fit sync from PurePulse`);
        return { success: true, data: latestData };
      } else {
        console.log('📭 No Google Fit sync data found in PurePulse');
        return { success: false, data: null };
      }
    } catch (error) {
      console.error('❌ Error retrieving Google Fit sync data from PurePulse:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Store user health profile
  async storeUserHealthProfile(userId, profile) {
    console.log(`👤 Storing health profile for user: ${userId} in PurePulse`);
    
    try {
      const docRef = doc(db, this.collections.userHealthProfiles, userId);
      
      const profileData = {
        ...profile,
        updatedAt: new Date().toISOString(),
        createdAt: serverTimestamp()
      };
      
      await setDoc(docRef, profileData, { merge: true });
      console.log('✅ User health profile stored in PurePulse');
      
      return { success: true, id: docRef.id };
    } catch (error) {
      console.error('❌ Error storing user health profile in PurePulse:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Get user health profile
  async getUserHealthProfile(userId) {
    console.log(`👤 Retrieving health profile for user: ${userId} from PurePulse`);
    
    try {
      const docRef = doc(db, this.collections.userHealthProfiles, userId);
      const docSnap = await getDocs(query(collection(db, this.collections.userHealthProfiles), where('__name__', '==', userId)));
      
      if (!docSnap.empty) {
        const profile = docSnap.docs[0].data();
        console.log('✅ Retrieved user health profile from PurePulse');
        return { success: true, profile };
      } else {
        console.log('📭 No health profile found in PurePulse');
        return { success: false, profile: null };
      }
    } catch (error) {
      console.error('❌ Error retrieving user health profile from PurePulse:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Get health statistics
  async getHealthStats(userId, days = 7) {
    console.log(`📈 Calculating health statistics for user: ${userId} in PurePulse`);
    
    try {
      const metrics = await this.getHealthMetrics(userId, days);
      
      const stats = {
        heartRate: this.calculateMetricStats(metrics.heartRate),
        steps: this.calculateMetricStats(metrics.steps),
        calories: this.calculateMetricStats(metrics.calories),
        summary: {
          totalReadings: metrics.heartRate.length + metrics.steps.length + metrics.calories.length,
          daysAnalyzed: days,
          lastSync: metrics.heartRate[0]?.date || metrics.steps[0]?.date || metrics.calories[0]?.date || null
        }
      };
      
      console.log(`✅ Calculated health statistics for PurePulse dashboard`);
      return stats;
    } catch (error) {
      console.error('❌ Error calculating health statistics for PurePulse:', error.message);
      return null;
    }
  }

  // Helper methods for categorization
  categorizeHeartRate(hr) {
    if (hr < 60) return 'low';
    if (hr <= 100) return 'normal';
    if (hr <= 120) return 'elevated';
    return 'high';
  }

  categorizeSteps(steps) {
    if (steps < 3000) return 'low';
    if (steps < 7000) return 'moderate';
    if (steps < 10000) return 'active';
    return 'highly_active';
  }

  categorizeCalories(calories) {
    if (calories < 100) return 'very_low';
    if (calories < 300) return 'low';
    if (calories < 600) return 'moderate';
    if (calories < 1000) return 'high';
    return 'very_high';
  }

  // Calculate statistics for a metric
  calculateMetricStats(data) {
    if (!data || data.length === 0) {
      return { count: 0, average: 0, min: 0, max: 0, latest: null };
    }
    
    const values = data.map(d => d.value).filter(v => v !== null && v !== undefined);
    
    if (values.length === 0) {
      return { count: 0, average: 0, min: 0, max: 0, latest: null };
    }
    
    const sum = values.reduce((a, b) => a + b, 0);
    
    return {
      count: data.length,
      average: Math.round((sum / values.length) * 100) / 100,
      min: Math.min(...values),
      max: Math.max(...values),
      latest: data[0] // Already ordered by timestamp desc
    };
  }

  // Format data for PurePulse dashboard
  formatForDashboard(healthData) {
    console.log('📊 Formatting health data for PurePulse dashboard');
    
    return {
      heartRate: {
        current: healthData.heartRate?.[0]?.value || 0,
        trend: this.calculateTrend(healthData.heartRate?.slice(0, 10) || []),
        category: healthData.heartRate?.[0]?.category || 'unknown',
        data: healthData.heartRate?.slice(0, 20) || []
      },
      steps: {
        today: healthData.steps?.reduce((sum, s) => sum + (s.value || 0), 0) || 0,
        trend: this.calculateTrend(healthData.steps?.slice(0, 7) || []),
        category: this.categorizeSteps(healthData.steps?.reduce((sum, s) => sum + (s.value || 0), 0) || 0),
        data: healthData.steps?.slice(0, 7) || []
      },
      calories: {
        today: healthData.calories?.reduce((sum, c) => sum + (c.value || 0), 0) || 0,
        trend: this.calculateTrend(healthData.calories?.slice(0, 7) || []),
        category: this.categorizeCalories(healthData.calories?.reduce((sum, c) => sum + (c.value || 0), 0) || 0),
        data: healthData.calories?.slice(0, 7) || []
      }
    };
  }

  // Calculate trend (increasing, decreasing, stable)
  calculateTrend(data) {
    if (data.length < 2) return 'stable';
    
    const recent = data.slice(0, 3).map(d => d.value);
    const older = data.slice(3, 6).map(d => d.value);
    
    if (recent.length === 0 || older.length === 0) return 'stable';
    
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
    
    const difference = ((recentAvg - olderAvg) / olderAvg) * 100;
    
    if (difference > 5) return 'increasing';
    if (difference < -5) return 'decreasing';
    return 'stable';
  }
}

export default PurePulseHealthService;