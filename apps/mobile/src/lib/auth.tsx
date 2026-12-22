import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, authStore, ApiError } from './api';
import type { AuthTokens, User } from '@hotspotcloud/shared';

interface AuthState {
  user: User | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Store tokens returned by register/login and enter the session. */
  applyTokens: (tokens: AuthTokens) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  ready: false,
  signIn: async () => {},
  applyTokens: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    authStore.getUser()
      .then(setUser)
      .finally(() => setReady(true));
  }, []);

  const applyTokens = async (res: AuthTokens) => {
    await authStore.signIn(res);
    setUser(res.user);
  };

  const signIn = async (email: string, password: string) => {
    const res = await api.post<AuthTokens>('/auth/login', { email, password });
    await applyTokens(res);
  };

  const signOut = async () => {
    await authStore.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signOut, applyTokens }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
export { ApiError };
