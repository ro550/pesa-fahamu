
import { createContext, useContext, useEffect, useState } from 'react';
import { clearToken, DEMO_TOKEN, getToken, setToken } from '../services/api.js';
import * as authService from '../services/auth.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Track authentication loading while a saved token is being verified.
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Restore the user's session by validating the saved token with the backend.
  useEffect(() => {
    if (!getToken()) return;

    authService
      .getMe()
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const data = await authService.login(credentials);
    setToken(data.token);
    setUser(data.user);
  }

  async function signup(details) {
    const data = await authService.signup(details);
    setToken(data.token);
    setUser(data.user);
  }
  
  // Skips the server: requests are answered by the local sample data (see services/demoApi.js).
  async function startDemo() {
    setToken(DEMO_TOKEN);
    const data = await authService.getMe();
    setUser(data.user);
  }
  function logout() {
    clearToken();
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, signup, startDemo, logout }}>{children}</AuthContext.Provider>;
}

// Custom hook for accessing authentication state and actions across components.
export function useAuth() {
  return useContext(AuthContext);
}
