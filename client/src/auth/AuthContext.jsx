import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';
import { setHttpCsrfToken } from '../api/http';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [csrfToken, setCsrfToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const initAuth = useCallback(async () => {
    try {
      const data = await authApi.getMe();
      setUser(data.user);
      if (data.csrfToken) {
        setCsrfToken(data.csrfToken);
        setHttpCsrfToken(data.csrfToken);
      }
    } catch (_err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const login = async ({ username, password, role }) => {
    const data = await authApi.login({ username, password, role });
    setUser(data.user);
    if (data.csrfToken) {
      setCsrfToken(data.csrfToken);
      setHttpCsrfToken(data.csrfToken);
    }
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      // Immediately fetch fresh unauthenticated session & CSRF token for the next login
      try {
        const fresh = await authApi.getMe();
        if (fresh?.csrfToken) {
          setCsrfToken(fresh.csrfToken);
          setHttpCsrfToken(fresh.csrfToken);
        }
      } catch {
        // Fallback: unauthenticated session will be refreshed on next page load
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
