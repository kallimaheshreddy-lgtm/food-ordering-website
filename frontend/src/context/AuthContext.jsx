import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  useAuth as useClerkAuth,
  useClerk,
  useUser as useClerkUser,
} from '@clerk/react';
import { isClerkEnabled } from '../config/clerk';
import { authService } from '../services/authService';
import { setUserTokenGetter, tokenStorage } from '../services/api';

const AuthContext = createContext(null);

function LocalAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const tasks = [];
      if (tokenStorage.getUserToken()) {
        tasks.push(
          authService
            .me()
            .then((res) => setUser(res.data.user))
            .catch(() => {
              tokenStorage.clearUserToken();
              setUser(null);
            })
        );
      }
      if (tokenStorage.getAdminToken()) {
        tasks.push(
          authService
            .adminMe()
            .then((res) => setAdmin(res.data.admin))
            .catch(() => {
              tokenStorage.clearAdminToken();
              setAdmin(null);
            })
        );
      }
      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUserTokenGetter(null);
    loadSession();
  }, [loadSession]);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    tokenStorage.setUserToken(res.data.token);
    setUser(res.data.user);
    return res;
  }, []);

  const login = useCallback(async (payload) => {
    const res = await authService.login(payload);
    tokenStorage.setUserToken(res.data.token);
    setUser(res.data.user);
    return res;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clearUserToken();
    setUser(null);
  }, []);

  const adminLogin = useCallback(async (payload) => {
    const res = await authService.adminLogin(payload);
    tokenStorage.setAdminToken(res.data.token);
    setAdmin(res.data.admin);
    return res;
  }, []);

  const adminLogout = useCallback(() => {
    tokenStorage.clearAdminToken();
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        admin,
        loading,
        isClerkEnabled: false,
        isAuthenticated: Boolean(user),
        isAdminAuthenticated: Boolean(admin),
        register,
        login,
        logout,
        adminLogin,
        adminLogout,
        updateUserState: setUser,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function ClerkAuthProvider({ children }) {
  const { isLoaded: clerkLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const { signOut } = useClerk();

  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUserTokenGetter(async () => {
      if (!isSignedIn) return null;
      return getToken();
    });
    return () => setUserTokenGetter(null);
  }, [isSignedIn, getToken]);

  const loadSession = useCallback(async () => {
    if (!clerkLoaded) return;
    setLoading(true);
    try {
      const tasks = [];
      if (isSignedIn) {
        tasks.push(
          authService
            .me()
            .then((res) => setUser(res.data.user))
            .catch(() => {
              // Build safe fallback from Clerk profile while backend syncs
              if (clerkUser) {
                setUser({
                  full_name:
                    clerkUser.fullName ||
                    clerkUser.firstName ||
                    clerkUser.primaryEmailAddress?.emailAddress?.split('@')[0] ||
                    'Foodie Guest',
                  email: clerkUser.primaryEmailAddress?.emailAddress || '',
                  phone: clerkUser.primaryPhoneNumber?.phoneNumber || '',
                  avatar_url: clerkUser.imageUrl || null,
                });
              }
            })
        );
      } else {
        setUser(null);
      }

      if (tokenStorage.getAdminToken()) {
        tasks.push(
          authService
            .adminMe()
            .then((res) => setAdmin(res.data.admin))
            .catch(() => {
              tokenStorage.clearAdminToken();
              setAdmin(null);
            })
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [clerkLoaded, isSignedIn, clerkUser]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const logout = useCallback(async () => {
    await signOut({ redirectUrl: '/' });
    setUser(null);
  }, [signOut]);

  const adminLogin = useCallback(async (payload) => {
    const res = await authService.adminLogin(payload);
    tokenStorage.setAdminToken(res.data.token);
    setAdmin(res.data.admin);
    return res;
  }, []);

  const adminLogout = useCallback(() => {
    tokenStorage.clearAdminToken();
    setAdmin(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        clerkUser,
        admin,
        loading,
        isClerkEnabled: true,
        isAuthenticated: Boolean(isSignedIn),
        isAdminAuthenticated: Boolean(admin),
        register: async () => {
          throw new Error('Use the Clerk sign-up form.');
        },
        login: async () => {
          throw new Error('Use the Clerk sign-in form.');
        },
        logout,
        adminLogin,
        adminLogout,
        updateUserState: setUser,
        refreshSession: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function AuthProvider({ children }) {
  return isClerkEnabled ? (
    <ClerkAuthProvider>{children}</ClerkAuthProvider>
  ) : (
    <LocalAuthProvider>{children}</LocalAuthProvider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
