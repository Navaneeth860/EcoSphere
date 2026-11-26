/**
 * ============================================================================
 * FILE: src/context/AuthContext.jsx
 * MODULE: Authentication Context & Session Management
 * ============================================================================
 * 
 * DESCRIPTION:
 *   This file provides global user authentication state across EcoSphere.
 *   It manages registration, login, logout, session restoration via HttpOnly
 *   cookies (`/api/v1/auth/me`), and onboarding completion status.
 * 
 * WHAT IS INSIDE THIS FILE:
 *   - AuthContext & useAuth Hook
 *   - AuthProvider Component:
 *       * currentUser state (stores id, name, email, role, university, major)
 *       * loading state (blocks rendering until initial session verification finishes)
 *       * useEffect: Checks session on mount via api.auth.me()
 *       * login(): Dispatches credentials to backend and updates session state
 *       * register(): Registers a student in Supabase and updates session state
 *       * logout(): Dispatches logout to clear HttpOnly cookie and resets local state
 *       * completeOnboarding(): Flags hasCompletedOnboarding = true for user profile
 * 
 * WHERE TO EDIT IN THIS FILE:
 *   - To modify initial guest/demo student defaults -> Edit INITIAL_USER in storageService.js.
 *   - To modify session check on mount -> Edit checkSession() (lines 45-65).
 *   - To modify registration default values (university, major) -> Edit register() (lines 105-125).
 * ============================================================================
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_USER, getStoredData, setStoredData } from '../services/storageService';
import api from '../services/api';

// Create React Context instance
const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  // ============================================================================
  // LOCAL COMPONENT STATE: USER SESSION & LOADING
  // ============================================================================
  const [currentUser, setCurrentUser] = useState(() => {
    return getStoredData('user', INITIAL_USER);
  });
  const [loading, setLoading] = useState(true);

  // ============================================================================
  // EFFECT: VALIDATE SESSION ON MOUNT WITH BACKEND (COOKIE HYDRATION)
  // ============================================================================
  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const res = await api.auth.me();
        if (isMounted && res.success && res.user) {
          setCurrentUser(res.user);
          setStoredData('user', res.user);
        }
      } catch (err) {
        // Not authenticated or server offline - keep cached or initial fallback
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    checkSession();
    return () => { isMounted = false; };
  }, []);

  // Sync state changes to browser localStorage cache
  useEffect(() => {
    if (currentUser) {
      setStoredData('user', currentUser);
    } else {
      localStorage.removeItem('ecosphere_user');
    }
  }, [currentUser]);

  // ============================================================================
  // METHOD: USER LOGIN
  // ============================================================================
  const login = async (email, password) => {
    try {
      const res = await api.auth.login(email, password);
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setStoredData('user', res.user);
        return res.user;
      }
      throw new Error('Login failed');
    } catch (err) {
      // Offline fallback: if backend is unreachable, check demo student credentials
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        if (email === 'chetan.rao.cs23@bmsce.ac.in') {
          setCurrentUser(INITIAL_USER);
          return INITIAL_USER;
        }
      }
      throw err;
    }
  };

  // ============================================================================
  // METHOD: USER REGISTRATION
  // ============================================================================
  const register = async (
    name,
    email,
    password,
    university = 'B.M.S. College of Engineering (BMSCE), Basavanagudi'
  ) => {
    try {
      const res = await api.auth.register({
        name,
        email,
        password,
        role: 'student',
        university,
        major: 'B.E. Computer Science & Engineering'
      });
      if (res.success && res.user) {
        setCurrentUser(res.user);
        setStoredData('user', res.user);
        return res.user;
      }
      throw new Error('Registration failed');
    } catch (err) {
      throw err;
    }
  };

  // ============================================================================
  // METHOD: USER LOGOUT
  // ============================================================================
  const logout = async () => {
    try {
      await api.auth.logout().catch(() => {});
    } finally {
      setCurrentUser(null);
      localStorage.removeItem('ecosphere_user');
    }
  };

  // ============================================================================
  // METHOD: MARK ONBOARDING COMPLETED
  // ============================================================================
  const completeOnboarding = () => {
    if (currentUser) {
      const updated = { ...currentUser, hasCompletedOnboarding: true };
      setCurrentUser(updated);
      setStoredData('user', updated);
    }
  };

  // ============================================================================
  // METHOD: UPDATE ACTIVE BENGALURU COLLEGE / CAMPUS
  // ============================================================================
  const updateCollege = (collegeName) => {
    if (currentUser && collegeName) {
      const updated = { ...currentUser, university: collegeName };
      setCurrentUser(updated);
      setStoredData('user', updated);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, register, logout, completeOnboarding, updateCollege }}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to consume auth context
export function useAuth() {
  return useContext(AuthContext);
}
