import React from 'react';
import { auth, db } from '../firebase/config';
import { signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import type { User } from 'firebase/auth';

// Placeholder for future charts
const AQIChartPlaceholder = () => (
  <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center shadow-inner">
    <p className="text-gray-400 font-medium text-lg">AQI Trend Chart (Coming Soon!)</p>
  </div>
);

interface DashboardProps {
  user: User;
  profile: any;
}

const Dashboard: React.FC<DashboardProps> = ({ user, profile }) => {
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut(auth);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-sky-100 font-sans text-gray-800">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-cyan-700">PurePulse</h1>
          <nav>
            <button
              onClick={handleSignOut}
              className="px-6 py-2 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 transition transform hover:scale-105"
            >
              Sign Out
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h2 className="text-4xl font-extrabold text-gray-800 mb-8">Welcome, {profile.name}!</h2>
        
        {/* Key Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-10">
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 transition transform hover:scale-103 hover:shadow-xl duration-300">
            <h3 className="text-xl font-bold text-cyan-600 mb-3">Live AQI - {profile.city}</h3>
            <p className="text-7xl font-extrabold text-green-500 leading-tight">42</p>
            <p className="text-xl font-semibold text-green-600">Good</p>
            <p className="text-sm text-gray-500 mt-2">Last updated: Just now</p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 transition transform hover:scale-103 hover:shadow-xl duration-300">
            <h3 className="text-xl font-bold text-gray-700 mb-3">Today's Health Advisory</h3>
            <p className="text-lg text-gray-800 mb-2">
              <span className="font-semibold text-green-600">Great air quality!</span> Enjoy your morning walk.
            </p>
            <p className="text-gray-600 text-sm">Based on your health condition ({profile.healthCondition}).</p>
          </div>
          <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100 transition transform hover:scale-103 hover:shadow-xl duration-300">
            <h3 className="text-xl font-bold text-gray-700 mb-3">Your Profile Snapshot</h3>
            <p className="text-lg text-gray-700"><strong>Email:</strong> {user.email}</p>
            <p className="text-lg text-gray-700"><strong>City:</strong> {profile.city}</p>
            <p className="text-lg text-gray-700"><strong>Health:</strong> {profile.healthCondition}</p>
          </div>
        </div>

        {/* Detailed Insights Section */}
        <div className="bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
          <h3 className="text-2xl font-bold text-gray-800 mb-5">Detailed Air Quality Insights</h3>
          <AQIChartPlaceholder />
          <p className="text-gray-600 mt-6 text-center">
            More personalized data visualizations and historical trends coming soon!
          </p>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;