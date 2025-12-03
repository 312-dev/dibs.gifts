import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { getAuthToken, setAuthToken, clearAuthToken } from '../trpc/client';
import * as Crypto from 'expo-crypto';

interface User {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
}

type MagicLinkStatus = 'idle' | 'sent' | 'polling' | 'completed' | 'expired' | 'error';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  // Magic link methods
  sendMagicLink: (email: string) => Promise<{ success: boolean; error?: string }>;
  magicLinkStatus: MagicLinkStatus;
  magicLinkEmail: string | null;
  resetMagicLinkState: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: React.ReactNode;
  apiBaseUrl: string;
}

const POLL_INTERVAL_MS = 3000; // Poll every 3 seconds
const POLL_TIMEOUT_MS = 10 * 60 * 1000; // Stop polling after 10 minutes

export function AuthProvider({ children, apiBaseUrl }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Magic link state
  const [magicLinkStatus, setMagicLinkStatus] = useState<MagicLinkStatus>('idle');
  const [magicLinkEmail, setMagicLinkEmail] = useState<string | null>(null);
  const [authSessionId, setAuthSessionId] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    };
  }, []);

  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
  }, []);

  const resetMagicLinkState = useCallback(() => {
    stopPolling();
    setMagicLinkStatus('idle');
    setMagicLinkEmail(null);
    setAuthSessionId(null);
  }, [stopPolling]);

  // Fetch current user from token
  const refreshUser = useCallback(async () => {
    try {
      const token = await getAuthToken();
      if (!token) {
        setUser(null);
        return;
      }

      // Validate token and get user info from API
      const response = await fetch(`${apiBaseUrl}/api/auth/mobile/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else {
        // Token is invalid, clear it
        await clearAuthToken();
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, [apiBaseUrl]);

  // Initialize auth state on mount
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      await refreshUser();
      setIsLoading(false);
    };
    init();
  }, [refreshUser]);

  const signIn = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${apiBaseUrl}/api/auth/mobile/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.token) {
        await setAuthToken(data.token);
        setUser(data.user);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Login failed' };
      }
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  const signOut = async () => {
    await clearAuthToken();
    setUser(null);
    resetMagicLinkState();
  };

  // Check magic link auth status
  const checkAuthStatus = useCallback(async (sessionId: string) => {
    try {
      // Pass mobile=true to get a JWT token when completed
      const res = await fetch(`${apiBaseUrl}/api/auth/magic-link-status?id=${sessionId}&mobile=true`);
      if (!res.ok) return;

      const data = await res.json();

      if (data.status === 'completed' && data.token) {
        stopPolling();
        setMagicLinkStatus('completed');
        // Set the token and user from response
        await setAuthToken(data.token);
        if (data.user) {
          setUser(data.user);
        } else {
          await refreshUser();
        }
      } else if (data.status === 'completed') {
        // Completed but no token yet - keep polling
        // This handles the case where the session is marked completed but user lookup fails
      } else if (data.status === 'expired') {
        stopPolling();
        setMagicLinkStatus('expired');
      }
    } catch (err) {
      console.error('Error checking auth status:', err);
    }
  }, [apiBaseUrl, stopPolling, refreshUser]);

  // Start polling for magic link completion
  const startPolling = useCallback((sessionId: string) => {
    setMagicLinkStatus('polling');

    // Start polling interval
    pollIntervalRef.current = setInterval(() => {
      checkAuthStatus(sessionId);
    }, POLL_INTERVAL_MS);

    // Set timeout to stop polling after 10 minutes
    pollTimeoutRef.current = setTimeout(() => {
      stopPolling();
      setMagicLinkStatus('expired');
    }, POLL_TIMEOUT_MS);
  }, [checkAuthStatus, stopPolling]);

  // Send magic link email
  const sendMagicLink = async (email: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Generate a unique session ID
      const newAuthSessionId = Crypto.randomUUID();

      // Register the session with the server
      const registerRes = await fetch(`${apiBaseUrl}/api/auth/magic-link-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, authSessionId: newAuthSessionId }),
      });

      if (!registerRes.ok) {
        const data = await registerRes.json();
        return { success: false, error: data.error || 'Failed to register session' };
      }

      // Trigger magic link email via NextAuth
      const callbackUrl = `/auth/mobile-callback?authSessionId=${newAuthSessionId}`;
      const signInRes = await fetch(`${apiBaseUrl}/api/auth/mobile/magic-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, callbackUrl }),
      });

      if (!signInRes.ok) {
        const data = await signInRes.json();
        return { success: false, error: data.error || 'Failed to send magic link' };
      }

      // Start polling for completion
      setMagicLinkEmail(email);
      setAuthSessionId(newAuthSessionId);
      setMagicLinkStatus('sent');
      startPolling(newAuthSessionId);

      return { success: true };
    } catch (err) {
      console.error('Magic link error:', err);
      setMagicLinkStatus('error');
      return { success: false, error: 'Network error. Please try again.' };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        signIn,
        signOut,
        refreshUser,
        sendMagicLink,
        magicLinkStatus,
        magicLinkEmail,
        resetMagicLinkState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
