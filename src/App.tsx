import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase/config';
import type { User } from 'firebase/auth';

import AuthPage from './pages/AuthPage';
import ProfileSetup from './pages/ProfileSetup/ProfileSetup';
import Dashboard from './pages/Dashboard';
import AirQualityHotspotDetection from './components/AirQualityHotspotDetection';
import SummaryDashboard from './components/SummaryDashboard';
import SimpleSummaryDashboard from './components/SimpleSummaryDashboard';
import RealTimeMLDashboard from './components/RealTimeMLDashboard';

const ProtectedRoute: React.FC<{ user: User | null; userProfile: any | null; loading: boolean }> = ({ user, userProfile, loading }) => {
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-cyan-50 to-teal-50">
        <div className="text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-teal-600 border-r-transparent"></div>
          <p className="mt-4 text-lg text-slate-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }
  if (!user) {
    console.log('No user, redirecting to login');
    return <Navigate to="/login" replace />;
  }
  if (!userProfile) {
    console.log('No profile, redirecting to complete-profile');
    return <Navigate to="/complete-profile" replace />;
  }
  console.log('User authenticated with profile, rendering dashboard');
  return <Outlet />;
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // This function fetches the profile from Firestore
  const fetchUserProfile = async (currentUser: User) => {
    try {
      console.log('Fetching profile for user:', currentUser.uid);
      const docRef = doc(db, 'users', currentUser.uid);
      const docSnap = await getDoc(docRef);
      const profileData = docSnap.exists() ? docSnap.data() : null;
      console.log('Profile data:', profileData);
      setUserProfile(profileData);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUserProfile(null);
    }
  };
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        console.log('Auth state changed:', currentUser?.email || 'No user');
        if (currentUser && currentUser.emailVerified) {
          setUser(currentUser);
          await fetchUserProfile(currentUser); // Fetch profile on login
        } else {
          setUser(null);
          setUserProfile(null);
        }
      } catch (error) {
        console.error('Error in auth state change:', error);
        setUser(null);
        setUserProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // This function will be called by the child component (ProfileSetup)
  const handleProfileCompletion = async () => {
    if (user) {
      // Re-fetch the profile data to update the state
      await fetchUserProfile(user);
    }
  };

  return (
    <Routes>
      <Route 
        path="/login" 
        element={!user ? <AuthPage error={authError} setError={setAuthError} /> : <Navigate to="/" replace />} 
      />
      <Route 
        path="/complete-profile" 
        element={
          user && !userProfile 
            ? <ProfileSetup user={user} onProfileComplete={handleProfileCompletion} /> 
            : <Navigate to="/" replace />
        } 
      />
      <Route element={<ProtectedRoute user={user} userProfile={userProfile} loading={loading} />}>
        <Route path="/" element={<Dashboard user={user!} profile={userProfile} />} />
      </Route>
      {/* Air Quality Routes */}
      <Route path="/air-quality" element={<AirQualityHotspotDetection />} />
      <Route path="/hotspot-detection" element={<AirQualityHotspotDetection />} />
      <Route path="/ml-dashboard" element={<SummaryDashboard />} />
      <Route path="/intelligence" element={<RealTimeMLDashboard />} />
      <Route path="*" element={<Navigate to={user && userProfile ? "/" : "/login"} replace />} />
    </Routes>
  );
};

export default App;