import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase/config';
import type { User } from 'firebase/auth';

import AuthPage from './pages/AuthPage';
import ProfileSetup from './pages/ProfileSetup/ProfileSetup';
import Dashboard from './pages/Dashboard';

const ProtectedRoute: React.FC<{ user: User | null; userProfile: any | null; loading: boolean }> = ({ user, userProfile, loading }) => {
  if (loading) {
    return <div className="flex h-screen items-center justify-center"><div>Loading...</div></div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!userProfile) {
    return <Navigate to="/complete-profile" replace />;
  }
  return <Outlet />;
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  // This function fetches the profile from Firestore
  const fetchUserProfile = async (currentUser: User) => {
    const docRef = doc(db, 'users', currentUser.uid);
    const docSnap = await getDoc(docRef);
    setUserProfile(docSnap.exists() ? docSnap.data() : null);
  };
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      if (currentUser && currentUser.emailVerified) {
        setUser(currentUser);
        await fetchUserProfile(currentUser); // Fetch profile on login
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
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
      <Route path="*" element={<Navigate to={user && userProfile ? "/" : "/login"} replace />} />
    </Routes>
  );
};

export default App;