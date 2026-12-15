import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { authAPI } from "../api/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session when application starts
  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        const currentUser = await authAPI.getMe();
        if (active) setUser(currentUser);
      } catch {
        try {
          await authAPI.refresh();
          const currentUser = await authAPI.getMe();
          if (active) setUser(currentUser);
        } catch {
          if (active) setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  // Login
  const login = async (email, password) => {
    try {
      const result = await authAPI.login({ email, password });
      const currentUser = result?.user ?? (await authAPI.getMe());
      setUser(currentUser);

      return { ok: true, user: currentUser };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  // Signup
  const signup = async ({ name, email, password }) => {
    try {
      const result = await authAPI.register({ name, email, password });
      const currentUser = result?.user ?? (await authAPI.getMe());
      setUser(currentUser);

      return { ok: true, user: currentUser };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  };

  // Logout
  const logout = async () => {
    try {
      await authAPI.logout();
      setUser(null);

      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error.message,
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}