"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { User, LoginCredentials, AuthState } from '@/lib/auth';
import {
  login as apiLogin,
  getCurrentUser,
  logout as apiLogout,
  getStoredToken,
  storeToken,
  getStoredUser,
  storeUser,
} from '@/lib/auth';

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = getStoredToken();
      const storedUser = getStoredUser();

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);

        // Verify token is still valid by fetching user info
        try {
          const freshUser = await getCurrentUser(storedToken);
          setUser(freshUser);
          storeUser(freshUser);
        } catch (error) {
          // Token is invalid, clear auth
          apiLogout();
          setToken(null);
          setUser(null);
        }
      }

      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true);
    try {
      // Login and get token
      const tokens = await apiLogin(credentials);
      const accessToken = tokens.access_token;

      // Get user info
      const userInfo = await getCurrentUser(accessToken);

      // Store in state and localStorage
      setToken(accessToken);
      setUser(userInfo);
      storeToken(accessToken);
      storeUser(userInfo);

      // Redirect to dashboard
      router.push('/dashboard');
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    apiLogout();
    setToken(null);
    setUser(null);
    router.push('/login');
  };

  const refreshUser = async () => {
    if (!token) return;

    try {
      const freshUser = await getCurrentUser(token);
      setUser(freshUser);
      storeUser(freshUser);
    } catch (error) {
      // Token is invalid, logout
      logout();
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    isLoading,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
