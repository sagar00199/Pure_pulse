import React, { useState } from 'react';
import { auth } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import type { User } from 'firebase/auth';
import ProfileDrawer from '../components/ProfileDrawer';
import GoogleFitDashboard from '../components/GoogleFitDashboard';

interface DashboardProps {
  user: User;
  profile: any;
}

const Dashboard: React.FC<DashboardProps> = ({ user, profile }) => {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-teal-50 to-cyan-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-4 lg:py-5">
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 sm:gap-0">
            {/* Logo Section */}
            <div className="flex items-center justify-between sm:justify-start">
              <div className="flex flex-col">
                {/* Logo and Title in one line */}
                <div className="flex items-center space-x-2">
                  <img src="LOGO.png" alt="PurePulse Logo" className="h-12" />
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-teal-700">
                    PurePulse
                  </h1>
                </div>

                {/* Subtitle in next line */}
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Real-time performance metrics and insights
                </p>
              </div>

              {/* Mobile Sign Out */}
              <button
                onClick={handleSignOut}
                title="Sign Out"
                className="sm:hidden inline-flex items-center px-2.5 py-1.5 bg-slate-700 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-all duration-200"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3">
              {/* Desktop Sign Out */}
              <button
                onClick={handleSignOut}
                className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-all duration-200 order-2"
              >
                <span>Sign Out</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>

              {/* Profile Button */}
              <button
                onClick={() => setIsProfileOpen(true)}
                className="flex-1 sm:flex-none flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2 bg-cyan-50 hover:bg-cyan-100 rounded-lg transition-all duration-200 order-1"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-cyan-500 flex items-center justify-center shrink-0">
                  <span className="text-xs sm:text-sm font-semibold text-white">{profile.name[0].toUpperCase()}</span>
                </div>
                <span className="text-slate-700 font-medium text-xs sm:text-sm truncate">{profile.name}</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      <ProfileDrawer
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
        profile={profile}
      />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        {/* Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 mb-1">
            Welcome back, {profile.name.split(' ')[0]}
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">Monitor air quality with AI-powered intelligence</p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6 sm:mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`${
                  activeTab === 'overview'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm`}
              >
                Air Quality Overview
              </button>
              <button
                onClick={() => setActiveTab('health')}
                className={`${
                  activeTab === 'health'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm`}
              >
                Health Metrics
              </button>
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-slate-100">
            <div className="flex items-start justify-between mb-2 sm:mb-3">
              <div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mb-1">Total Alerts</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-800">1,250</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-medium text-emerald-600">
              <span className="mr-1">↗</span>
              <span>+15.2%</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-slate-100">
            <div className="flex items-start justify-between mb-2 sm:mb-3">
              <div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mb-1">Active Monitors</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-800">830</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-medium text-emerald-600">
              <span className="mr-1">↗</span>
              <span>+8.1%</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-slate-100">
            <div className="flex items-start justify-between mb-2 sm:mb-3">
              <div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mb-1">Avg AQI Rating</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-800">4.7</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-medium text-emerald-600">
              <span className="mr-1">↗</span>
              <span>+0.2</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-slate-100">
            <div className="flex items-start justify-between mb-2 sm:mb-3">
              <div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mb-1">Data Coverage</p>
                <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-800">68%</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-cyan-50 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-medium text-red-600">
              <span className="mr-1">↘</span>
              <span>-2.3%</span>
            </div>
          </div>
        </div>

        {/* AI Intelligence Hub */}
        <div className="mb-6 sm:mb-8">
          <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-1">AI Intelligence Hub</h3>
          <p className="text-xs sm:text-sm text-slate-500 mb-4 sm:mb-6">Advanced monitoring and predictions</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* ML Intelligence Card */}
            <div
              onClick={() => navigate('/intelligence')}
              className="group bg-white rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md border border-slate-200 cursor-pointer transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <div className="px-2 sm:px-3 py-1 bg-cyan-50 text-cyan-600 text-xs font-semibold rounded-full">
                  AI Powered
                </div>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">ML Intelligence</h4>
              <p className="text-slate-600 text-xs sm:text-sm mb-3 leading-relaxed">
                Advanced forecasting with 24-72 hour predictions and spatial analysis powered by machine learning.
              </p>
              <div className="flex items-center text-cyan-600 text-sm font-semibold">
                <span>Explore Insights</span>
                <span className="ml-1">→</span>
              </div>
            </div>

            {/* Enhanced Analytics Card */}
            <div
              onClick={() => navigate('/ml-dashboard')}
              className="group bg-white rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md border border-slate-200 cursor-pointer transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="px-2 sm:px-3 py-1 bg-cyan-50 text-cyan-600 text-xs font-semibold rounded-full">
                  Real-time
                </div>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">Enhanced Analytics</h4>
              <p className="text-slate-600 text-xs sm:text-sm mb-3 leading-relaxed">
                Interactive maps with spatial interpolation, automated alerts, and real-time risk mapping.
              </p>
              <div className="flex items-center text-cyan-600 text-sm font-semibold">
                <span>View Dashboard</span>
                <span className="ml-1">→</span>
              </div>
            </div>

            {/* Hotspot Detection Card */}
            <div
              onClick={() => navigate('/hotspot-detection')}
              className="group bg-white rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md border border-slate-200 cursor-pointer transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
                  </svg>
                </div>
                <div className="px-2 sm:px-3 py-1 bg-cyan-50 text-cyan-600 text-xs font-semibold rounded-full">
                  Live Data
                </div>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">Hotspot Detection</h4>
              <p className="text-slate-600 text-xs sm:text-sm mb-3 leading-relaxed">
                Identify pollution hotspots with live mapping and localized forecasts for your area.
              </p>
              <div className="flex items-center text-cyan-600 text-sm font-semibold">
                <span>Detect Hotspots</span>
                <span className="ml-1">→</span>
              </div>
            </div>
          </div>
        </div>

        {/* Monitoring & Visualization */}
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-1">Monitoring & Visualization</h3>
          <p className="text-xs sm:text-sm text-slate-500 mb-4 sm:mb-6">Real-time data and insights</p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Live City Map Card */}
            <div
              onClick={() => navigate(`/air-quality?city=${profile.city}`)}
              className="lg:col-span-2 group bg-white rounded-xl p-5 sm:p-6 shadow-sm hover:shadow-md border border-slate-200 cursor-pointer transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-cyan-50 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <div className="px-2 sm:px-3 py-1 bg-cyan-50 text-cyan-600 text-xs font-semibold rounded-full">
                  Live Data
                </div>
              </div>
              <h4 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">Live {profile.city} Map</h4>
              <p className="text-slate-600 text-xs sm:text-sm mb-3 leading-relaxed">
                Real-time AQI data from monitoring stations across {profile.city} with interactive markers.
              </p>
              <div className="flex items-center text-cyan-600 text-sm font-semibold">
                <span>Open Map</span>
                <span className="ml-1">→</span>
              </div>
            </div>

            {/* Quick Stats Card */}
            <div className="bg-white rounded-xl p-5 sm:p-6 shadow-sm border border-slate-200">
              <h4 className="text-base sm:text-lg font-bold text-slate-800 mb-5">Quick Overview</h4>
              <div className="space-y-4">
                <div className="p-4 bg-cyan-50 rounded-lg border border-cyan-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-500 font-medium mb-0.5">Your Location</p>
                      <p className="text-sm font-bold text-slate-800">{profile.city}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-cyan-50 rounded-lg border border-cyan-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-500 font-medium mb-0.5">Health Profile</p>
                      <p className="text-sm font-bold text-slate-800">{profile.healthCondition}</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-cyan-50 rounded-lg border border-cyan-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                      <svg className="w-5 h-5 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-slate-500 font-medium mb-0.5">Morning Activity</p>
                      <p className="text-sm font-bold text-slate-800">{profile.morningWalk === 'Yes' ? 'Active Walker' : 'Indoor Preference'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 sm:mt-12 text-center">
          <p className="text-slate-500 text-xs sm:text-sm">
            Powered by advanced AI algorithms and real-time monitoring systems
          </p>
        </div>
        </>
        )}

        {/* Google Fit Health Tab */}
        {activeTab === 'health' && (
          <GoogleFitDashboard user={{ uid: user.uid, email: user.email || undefined }} />
        )}
      </main>
    </div>
  );
};

export default Dashboard;