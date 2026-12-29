
import {
  useCallback,
  useEffect,
  useState,
} from "react";

import axios from "axios";
import api from "../api/client";
import { AuthContext } from "./authContextObject";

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
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setUser(null);
        return null;
      }

      setUser(null);
      console.error("Unable to refresh authenticated user:", error);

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
      } catch (error) {
        if (!cancelled) {
          setUser(null);

          if (
            !(
              axios.isAxiosError(error) &&
              error.response?.status === 401
            )
          ) {
            console.error("Initial authentication check failed:", error);
          }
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
