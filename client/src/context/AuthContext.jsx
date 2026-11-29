import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // restore the session on first load
  useEffect(() => {
    const { accessToken, refreshToken } = tokenStore.get();
    if (!accessToken && !refreshToken) { setLoading(false); return; }
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  // api.js fires this when a refresh fails
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const handleAuth = useCallback((data) => {
    tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async (email, password) =>
    handleAuth(await api('/auth/login', { method: 'POST', body: { email, password }, auth: false })), [handleAuth]);

  const register = useCallback(async (name, email, password) =>
    handleAuth(await api('/auth/register', { method: 'POST', body: { name, email, password }, auth: false })), [handleAuth]);

  const logout = useCallback(async () => {
    const { refreshToken } = tokenStore.get();
    try { await api('/auth/logout', { method: 'POST', body: { refreshToken }, auth: false }); } catch { /* ignore */ }
    tokenStore.clear();
    setUser(null);
  }, []);

  const savePreferences = useCallback(async (preferences) => {
    const d = await api('/auth/me', { method: 'PUT', body: { preferences } });
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === 'admin', login, register, logout, savePreferences }),
    [user, loading, login, register, logout, savePreferences]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
