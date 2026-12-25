// File: frontend/src/contexts/AuthContext.jsx

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/auth/auth.service';
import { dashboardService } from "../services/dashboard.service";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check current session via HTTP-only cookie on boot
  const checkAuth = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user || data.data?.user || data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [checkAuth]);

  // 1. Manual Email/Password Login
  const login = async (credentials) => {
    const data = await authService.login(credentials);
    const verifiedUser = data.user || data.data?.user || data;
    setUser(verifiedUser);
     await checkAuth();
    return data;
  };

  // 2. Google OAuth Login (THE MISSING FUNCTION)
  const loginWithGoogle = async ({ credential, code }) => {
    const data = await authService.googleAuth({ credential, code });
    const verifiedUser = data.user || data.data?.user || data;
    setUser(verifiedUser);
     await checkAuth();
    return verifiedUser;
  };

  // 3. Logout (Clears cookies)
  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };
  const refreshUser = async () => {
  try {
    const dashboard = await dashboardService.getCredits();

    setUser((prev) => ({
      ...prev,
      subscription: dashboard.subscription,
      credits: dashboard.credits,
    }));
  } catch (err) {
    console.error(err);
  }
};

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithGoogle, // <-- Ab ye globally accessible ho gaya
        logout,
        checkAuth,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};