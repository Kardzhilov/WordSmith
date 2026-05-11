import React, { createContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser, SessionResponse } from '@wordsmith/shared';
import {
  apiBootstrap,
  apiLogin,
  apiLogout,
  apiRegister,
  apiVerifyEmail,
  apiForgotPassword,
  apiResetPassword,
  onSessionChange,
  setAccessToken,
} from '../../services/apiClient';

export interface NativeAuthContextValue {
  user: AuthUser | null;
  isReady: boolean;
  signIn(email: string, password: string): Promise<SessionResponse>;
  signOut(): Promise<void>;
  register(input: { email: string; password: string; displayName: string }): Promise<{ id: string; email: string; message: string }>;
  verifyEmail(token: string): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, password: string): Promise<void>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const NativeAuthContext = createContext<NativeAuthContextValue>({
  user: null,
  isReady: false,
  signIn: async () => { throw new Error('NativeAuthProvider not mounted'); },
  signOut: async () => {},
  register: async () => { throw new Error('NativeAuthProvider not mounted'); },
  verifyEmail: async () => {},
  forgotPassword: async () => {},
  resetPassword: async () => {},
});

interface ProviderProps { children: ReactNode }

export const NativeAuthProvider: React.FC<ProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Bootstrap: try refreshing the session from the httpOnly cookie.
  useEffect(() => {
    let cancelled = false;
    apiBootstrap()
      .then((session) => {
        if (cancelled) return;
        setUser(session?.user ?? null);
      })
      .finally(() => { if (!cancelled) setIsReady(true); });
    return () => { cancelled = true; };
  }, []);

  // React to session changes coming from apiClient (refresh, logout, etc.)
  useEffect(() => onSessionChange((session) => {
    setUser(session?.user ?? null);
  }), []);

  const value = useMemo<NativeAuthContextValue>(() => ({
    user,
    isReady,
    async signIn(email, password) {
      const session = await apiLogin({ email, password });
      setUser(session.user);
      return session;
    },
    async signOut() {
      await apiLogout();
      setUser(null);
      setAccessToken(null);
    },
    async register(input) { return apiRegister(input); },
    async verifyEmail(token) { await apiVerifyEmail(token); },
    async forgotPassword(email) { await apiForgotPassword(email); },
    async resetPassword(token, password) { await apiResetPassword(token, password); },
  }), [user, isReady]);

  return <NativeAuthContext.Provider value={value}>{children}</NativeAuthContext.Provider>;
};
