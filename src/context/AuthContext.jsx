import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_USER, getStoredData, setStoredData } from '../services/storageService';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    return getStoredData('user', INITIAL_USER);
  });
  const [loading, setLoading] = useState(true);

  // Validate session on mount with backend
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

  useEffect(() => {
    if (currentUser) {
      setStoredData('user', currentUser);
    } else {
      localStorage.removeItem('ecosphere_user');
    }
  }, [currentUser]);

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
      // Offline fallback: if backend is unreachable, check demo credentials
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        const isDemoStudent = email === 'chetan.rao.cs23@bmsce.ac.in';
        const isDemoAdmin = email === 'sustainability.dean@bmsce.ac.in';
        if (isDemoStudent || isDemoAdmin) {
          const fallbackUser = isDemoAdmin
            ? { ...INITIAL_USER, id: 'adm_01', role: 'admin', name: 'Dr. H.S. Jagadeesh', email }
            : INITIAL_USER;
          setCurrentUser(fallbackUser);
          return fallbackUser;
        }
      }
      throw err;
    }
  };

  const register = async (name, email, password, role = 'student') => {
    try {
      const res = await api.auth.register({
        name,
        email,
        password,
        role,
        university: 'B.M.S. College of Engineering (BMSCE), Basavanagudi, Bengaluru',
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

  const logout = async () => {
    try {
      await api.auth.logout().catch(() => {});
    } finally {
      setCurrentUser(null);
      localStorage.removeItem('ecosphere_user');
    }
  };

  const completeOnboarding = () => {
    if (currentUser) {
      const updated = { ...currentUser, hasCompletedOnboarding: true };
      setCurrentUser(updated);
      setStoredData('user', updated);
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, loading, login, register, logout, completeOnboarding }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
