
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const response = await api.get("/auth/me");

      const authenticatedUser =
        response.data.data.user ?? response.data.data;

      setUser(authenticatedUser);

      return authenticatedUser;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  async function checkAuth() {
    try {
      const response = await api.get("/auth/me");
      const authenticatedUser =
        response.data.data.user ?? response.data.data;

      if (!cancelled) {
        setUser(authenticatedUser);
      }
    } catch {
      if (!cancelled) {
        setUser(null);
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  checkAuth();

  return () => {
    cancelled = true;
  };
}, []);

  async function login(credentials) {
    const response = await api.post("/auth/login", credentials);

    const authenticatedUser = await refreshUser();

    if (!authenticatedUser) {
      throw new Error(
        "Login succeeded, but account information could not be loaded."
      );
    }

    return {
      ...response.data,
      user: authenticatedUser,
    };
  }

  async function register(details) {
    const response = await api.post("/auth/register", details);

    await refreshUser();

    return response.data;
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
