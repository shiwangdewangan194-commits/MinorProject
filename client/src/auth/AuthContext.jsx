import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { authApi } from '../api/auth';
import { setHttpCsrfToken } from '../api/http';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [csrfToken, setCsrfToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const inFlightInitRef = useRef(null);
  const csrfRef = useRef(null);

  const syncCsrfToken = useCallback((token) => {
    if (token) {
      csrfRef.current = token;
      setCsrfToken(token);
      setHttpCsrfToken(token);
    }
  }, []);

  const initAuth = useCallback(async () => {
    if (inFlightInitRef.current) {
      return inFlightInitRef.current;
    }

    const run = (async () => {
      try {
        const data = await authApi.getMe();
        setUser(data.user);
        syncCsrfToken(data.csrfToken);
        return data;
      } catch {
        setUser(null);
        return null;
      } finally {
        inFlightInitRef.current = null;
        setLoading(false);
      }
    })();

    inFlightInitRef.current = run;
    return run;
  }, [syncCsrfToken]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const login = async ({ username, password, role }) => {
    if (!csrfRef.current) {
      await initAuth();
    }

    let data;
    try {
      data = await authApi.login({ username, password, role });
    } catch (err) {
      if (err?.code === 'CSRF_INVALID') {
        inFlightInitRef.current = null;
        await initAuth();
        data = await authApi.login({ username, password, role });
      } else {
        throw err;
      }
    }

    setUser(data.user);
    syncCsrfToken(data.csrfToken);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      try {
        const fresh = await authApi.getMe();
        syncCsrfToken(fresh?.csrfToken);
      } catch {
        // Fallback: session token refreshed on next page visit
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role,
        isAdmin: user?.role === 'admin',
        isOfficer: user?.role === 'officer',
        loading,
        csrfToken,
        login,
        logout,
        refreshUser: initAuth,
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
