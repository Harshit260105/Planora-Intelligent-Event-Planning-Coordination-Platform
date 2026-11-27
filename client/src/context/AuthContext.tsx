import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../lib/api';
import { User } from '../types';

// Auto sign-out after 2 hours of inactivity (must match server)
const INACTIVITY_LIMIT_MS = 2 * 60 * 60 * 1000;
const LAST_ACTIVE_KEY = 'planora_last_active';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (data: any) => Promise<{ success: boolean; message?: string }>;
  logout: (reason?: string) => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  inactivityWarning: boolean;
  dismissInactivityWarning: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [inactivityWarning, setInactivityWarning] = useState(false);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Record activity timestamp on user interactions
  const recordActivity = useCallback(() => {
    localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
  }, []);

  // Schedule auto-logout based on inactivity
  const scheduleInactivityCheck = useCallback((currentUser: User | null) => {
    // Clear any existing timers
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);

    if (!currentUser) return;

    const lastActive = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || '0', 10);
    const now = Date.now();
    const elapsed = now - lastActive;
    const remaining = INACTIVITY_LIMIT_MS - elapsed;

    if (remaining <= 0) {
      // Already past the inactivity limit — sign out immediately
      doLogout('inactivity');
      return;
    }

    // Show a warning 5 minutes before logout
    const WARNING_BEFORE_MS = 5 * 60 * 1000;
    const warningIn = remaining - WARNING_BEFORE_MS;
    if (warningIn > 0) {
      warningTimerRef.current = setTimeout(() => {
        setInactivityWarning(true);
      }, warningIn);
    } else {
      setInactivityWarning(true);
    }

    // Auto-logout when time is up
    inactivityTimerRef.current = setTimeout(() => {
      doLogout('inactivity');
    }, remaining);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const doLogout = async (reason?: string) => {
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    setInactivityWarning(false);
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('planora_token');
      localStorage.removeItem(LAST_ACTIVE_KEY);
      setUser(null);
      if (reason === 'inactivity') {
        // Redirect with a message param so the UI can show a banner
        window.location.href = '/?signed_out=inactivity';
      } else {
        window.location.href = '/';
      }
    }
  };

  const checkAuth = async () => {
    const token = localStorage.getItem('planora_token');
    if (!token) {
      setLoading(false);
      return;
    }

    // Check local inactivity before hitting the server
    const lastActive = parseInt(localStorage.getItem(LAST_ACTIVE_KEY) || '0', 10);
    if (lastActive && Date.now() - lastActive > INACTIVITY_LIMIT_MS) {
      localStorage.removeItem('planora_token');
      localStorage.removeItem(LAST_ACTIVE_KEY);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      if (res.data.success && res.data.data.user) {
        setUser(res.data.data.user);
        recordActivity();
        scheduleInactivityCheck(res.data.data.user);
      }
    } catch {
      localStorage.removeItem('planora_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  // Track user activity to reset the inactivity timer
  useEffect(() => {
    if (!user) return;

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    let debounceTimer: ReturnType<typeof setTimeout>;

    const handleActivity = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        recordActivity();
        scheduleInactivityCheck(user);
      }, 1000);
    };

    events.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));
    return () => {
      clearTimeout(debounceTimer);
      events.forEach((e) => window.removeEventListener(e, handleActivity));
    };
  }, [user, recordActivity, scheduleInactivityCheck]);

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('planora_token', res.data.data.token);
        recordActivity();
        setUser(res.data.data.user);
        scheduleInactivityCheck(res.data.data.user);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: res.data.message || 'Login failed' };
    } catch (err: any) {
      return {
        success: false,
        message: err.response?.data?.message || 'Invalid email or password',
      };
    }
  };

  const register = async (data: any) => {
    try {
      const res = await api.post('/auth/register', data);
      if (res.data.success) {
        localStorage.setItem('planora_token', res.data.data.token);
        recordActivity();
        setUser(res.data.data.user);
        scheduleInactivityCheck(res.data.data.user);
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, message: res.data.message || 'Registration failed' };
    } catch (err: any) {
      const fieldErrors = err.response?.data?.errors;
      const detailedMessage =
        Array.isArray(fieldErrors) && fieldErrors.length > 0
          ? fieldErrors.map((e: { message: string }) => e.message).join(' ')
          : err.response?.data?.message;
      return {
        success: false,
        message: detailedMessage || 'Registration failed',
      };
    }
  };

  const logout = async (reason?: string) => {
    await doLogout(reason);
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...userData });
    }
  };

  const openAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const dismissInactivityWarning = () => {
    setInactivityWarning(false);
    recordActivity();
    scheduleInactivityCheck(user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        inactivityWarning,
        dismissInactivityWarning,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
