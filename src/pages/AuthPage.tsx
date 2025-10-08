import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { auth, sendEmailVerification } from '../firebase/config';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { useNavigate } from 'react-router-dom';

// Import local image
import CleanAirCityImage from '../assets/login-signup-bg.jpg'; 

interface AuthPageProps {
  error: string;
  setError: (error: string) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ error, setError }) => {
  const [isLogin, setIsLogin] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false); // New loading state
  const navigate = useNavigate();

  const handleAuthAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setIsLoading(true); // Start loading

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        // App.tsx's onAuthStateChanged will handle the rest
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(userCredential.user);
        setMessage('Verification email sent! Please check your inbox and verify before logging in.');
      }
    } catch (err) {
      if (err instanceof FirebaseError) {
        switch (err.code) {
          case 'auth/user-not-found':
            setError('No account found with this email.');
            break;
          case 'auth/wrong-password':
            setError('Incorrect password. Please try again.');
            break;
          case 'auth/email-already-in-use':
            setError('This email address is already in use.');
            break;
          case 'auth/invalid-email':
            setError('Invalid email address format.');
            break;
          case 'auth/weak-password':
            setError('Password should be at least 6 characters.');
            break;
          default:
            setError('An error occurred. Please try again.');
        }
      } else {
        setError('An unknown error occurred.');
      }
    } finally {
      setIsLoading(false); // End loading
    }
  };

  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  };

  const buttonHover = {
    scale: 1.05,
    boxShadow: "0px 8px 15px rgba(0, 0, 0, 0.2)",
    transition: { duration: 0.2 }
  }

  const toggleHover = {
    scale: 1.05,
    color: "#007B8A", // A darker cyan for hover
    transition: { duration: 0.2 }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-teal-50 via-white to-sky-50 font-sans">
      <div className="flex w-full max-w-5xl overflow-hidden rounded-3xl shadow-2xl bg-white border border-gray-100">
        
        {/* Left Panel (Image & Marketing Text) */}
        <div className="hidden lg:flex flex-col justify-center items-center w-1/2 bg-gradient-to-b from-cyan-100 to-teal-50 p-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.8 }}
            className="mb-6"
          >
            <h2 className="text-4xl font-extrabold text-gray-800 leading-tight mb-2">
              Breathe Easier, Live Healthier
            </h2>
            <p className="text-lg text-gray-600 font-medium">Your Personalized Air Quality Companion</p>
          </motion.div>

          <motion.img
            src={CleanAirCityImage}
            alt="Clean Air City"
            className="rounded-xl shadow-lg object-cover w-full h-64 max-w-md"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4, duration: 0.8 }}
          />
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="text-sm mt-4 text-gray-700 font-semibold"
          >
            Real-time insights for your well-being.
          </motion.p>
        </div>

        {/* Right Panel (Form) */}
        <div className="w-full lg:w-1/2 p-10 flex flex-col justify-center">
          <motion.div
            key={isLogin ? 'login' : 'signup'}
            initial="hidden"
            animate="visible"
            variants={fadeIn}
          >
            <h3 className="text-3xl font-bold text-gray-800 mb-2">
              {isLogin ? 'Welcome Back!' : 'Join PurePulse Today'}
            </h3>
            <p className="text-base text-gray-600 mb-8">
              {isLogin ? 'Log in to track your air quality and health.' : 'Sign up for a healthier future.'}
            </p>

            <form onSubmit={handleAuthAction}>
              <div className="mb-5">
                <label htmlFor="email" className="block text-gray-700 text-sm font-medium mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 p-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition duration-200 ease-in-out"
                />
              </div>
              <div className="mb-6">
                <label htmlFor="password" className="block text-gray-700 text-sm font-medium mb-2">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 p-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition duration-200 ease-in-out"
                />
              </div>

              {message && <p className="text-green-600 text-sm mb-4 font-medium">{message}</p>}
              {error && <p className="text-red-500 text-sm mb-4 font-medium">{error}</p>}

              <motion.button
                type="submit"
                className="w-full bg-cyan-600 text-white font-semibold py-3 rounded-lg shadow-md transition-all duration-300 ease-in-out"
                whileHover={buttonHover}
                whileTap={{ scale: 0.98 }}
                disabled={isLoading} // Disable button when loading
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <motion.div
                      className="w-5 h-5 border-2 border-white border-t-2 border-t-transparent rounded-full animate-spin mr-2"
                      initial={{ rotate: 0 }}
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    ></motion.div>
                    {isLogin ? 'Logging In...' : 'Signing Up...'}
                  </div>
                ) : (
                  isLogin ? 'Login' : 'Sign Up'
                )}
              </motion.button>
            </form>

            <div className="mt-8 text-center text-sm text-gray-600">
              {isLogin ? (
                <p>Don’t have an account?{' '}
                  <motion.button
                    onClick={() => { setIsLogin(false); setError(''); setMessage(''); }}
                    className="text-cyan-700 font-semibold hover:underline"
                    whileHover={toggleHover}
                  >
                    Sign up
                  </motion.button>
                </p>
              ) : (
                <p>Already have an account?{' '}
                  <motion.button
                    onClick={() => { setIsLogin(true); setError(''); setMessage(''); }}
                    className="text-cyan-700 font-semibold hover:underline"
                    whileHover={toggleHover}
                  >
                    Login
                  </motion.button>
                </p>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;