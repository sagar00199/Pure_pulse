import { useState, useEffect } from 'react';
import { 
  Heart, 
  Activity, 
  Flame, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  RefreshCw,
  Link,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import GoogleFitFrontendService from '../services/GoogleFitFrontendService.js';

interface GoogleFitDashboardProps {
  user: {
    uid: string;
    email?: string;
  };
}

interface HealthData {
  heartRate: {
    current: number;
    trend: string;
    data: Array<{ time: string; value: number; timestamp: number }>;
  };
  steps: {
    total: number;
    trend: string;
    data: Array<{ time: string; value: number; timestamp: number }>;
  };
  calories: {
    total: number;
    trend: string;
    data: Array<{ time: string; value: number; timestamp: number }>;
  };
}

interface HealthInsight {
  type: string;
  level: string;
  message: string;
  value: number;
}

const GoogleFitDashboard = ({ user }: GoogleFitDashboardProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [googleFitService] = useState(new GoogleFitFrontendService());

  useEffect(() => {
    // Check if we're returning from Google OAuth
    const authResult = googleFitService.checkUrlForAuthResult();
    if (authResult) {
      if (authResult.success) {
        setIsConnected(true);
        setError(null);
        fetchHealthData();
      } else {
        setError(`Authentication failed: ${authResult.error}`);
      }
    }
    
    checkConnectionStatus();
    if (isConnected) {
      fetchHealthData();
    }
  }, []);

  const checkConnectionStatus = async () => {
    try {
      const connected = await googleFitService.isConnected();
      setIsConnected(connected);
      setLoading(false);
      
      if (connected) {
        fetchHealthData();
      }
    } catch (err) {
      setError('Failed to check Google Fit connection');
      setLoading(false);
    }
  };

  const fetchHealthData = async () => {
    try {
      setLoading(true);
      const data = await googleFitService.getHealthMetrics(7);
      const formattedData = googleFitService.formatHealthDataForDashboard(data);
      const healthInsights = googleFitService.getHealthInsights(data);
      
      setHealthData(formattedData);
      setInsights(healthInsights);
      setError(null);
    } catch (err) {
      setError('Failed to fetch health data');
    } finally {
      setLoading(false);
    }
  };

  const connectGoogleFit = async () => {
    try {
      setLoading(true);
      const authUrl = await googleFitService.getAuthUrl();
      window.open(authUrl, 'google-fit-auth', 'width=500,height=600');
      
      // Listen for auth completion (simplified)
      const checkAuth = setInterval(async () => {
        const connected = await googleFitService.isConnected();
        if (connected) {
          setIsConnected(true);
          clearInterval(checkAuth);
          fetchHealthData();
        }
      }, 2000);
      
      setTimeout(() => {
        clearInterval(checkAuth);
        setLoading(false);
      }, 30000);
    } catch (err) {
      setError('Failed to connect to Google Fit');
      setLoading(false);
    }
  };

  const syncToFirebase = async () => {
    try {
      setSyncing(true);
      await googleFitService.syncToFirebase(user.uid);
      setSyncing(false);
    } catch (err) {
      setError('Failed to sync data to Firebase');
      setSyncing(false);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'decreasing':
        return <TrendingDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getInsightIcon = (level: string) => {
    switch (level) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-teal-600" />
          <p className="text-gray-600">Loading Google Fit data...</p>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Link className="w-8 h-8 text-teal-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Connect Google Fit
          </h3>
          <p className="text-gray-600 mb-6">
            Connect your Google Fit account to track health metrics in PurePulse
          </p>
          <button
            onClick={connectGoogleFit}
            disabled={loading}
            className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Connecting...' : 'Connect Google Fit'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
              <Activity className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Health Metrics</h2>
              <p className="text-sm text-gray-600">Google Fit Integration</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={fetchHealthData}
              disabled={loading}
              title="Refresh data"
              className="p-2 text-gray-600 hover:text-teal-600 transition-colors"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={syncToFirebase}
              disabled={syncing}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Sync to Firebase'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      {healthData && (
        <>
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Heart Rate */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Heart className="w-8 h-8 text-red-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Heart Rate</h3>
                    <p className="text-sm text-gray-600">Latest BPM</p>
                  </div>
                </div>
                {getTrendIcon(healthData.heartRate.trend)}
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-2">
                {healthData.heartRate.current}
                <span className="text-sm font-normal text-gray-600 ml-2">BPM</span>
              </div>
              {healthData.heartRate.data.length > 0 && (
                <div className="h-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={healthData.heartRate.data}>
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#ef4444" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Steps */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Activity className="w-8 h-8 text-blue-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Steps</h3>
                    <p className="text-sm text-gray-600">Today</p>
                  </div>
                </div>
                {getTrendIcon(healthData.steps.trend)}
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-2">
                {healthData.steps.total?.toLocaleString()}
                <span className="text-sm font-normal text-gray-600 ml-2">steps</span>
              </div>
              {healthData.steps.data.length > 0 && (
                <div className="h-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={healthData.steps.data}>
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Calories */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Flame className="w-8 h-8 text-orange-500" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Calories</h3>
                    <p className="text-sm text-gray-600">Burned Today</p>
                  </div>
                </div>
                {getTrendIcon(healthData.calories.trend)}
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-2">
                {healthData.calories.total?.toLocaleString()}
                <span className="text-sm font-normal text-gray-600 ml-2">kcal</span>
              </div>
              {healthData.calories.data.length > 0 && (
                <div className="h-20">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={healthData.calories.data}>
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#f97316" 
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Detailed Charts */}
          {healthData.heartRate.data.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Heart Rate Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={healthData.heartRate.data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#ef4444" 
                      strokeWidth={2}
                      name="Heart Rate (BPM)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Health Insights */}
          {insights.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Health Insights</h3>
              <div className="space-y-3">
                {insights.map((insight, index) => (
                  <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                    {getInsightIcon(insight.level)}
                    <div className="flex-1">
                      <p className="text-sm text-gray-700">{insight.message}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Current value: {insight.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GoogleFitDashboard;