import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import { ApiError, apiRequest } from "../api/client";

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  profile: {
    homeCity: string | null;
    avatarUrl: string | null;
    bio: string | null;
    travelStyle: string | null;
  } | null;
};

export type LoginInput = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type RegisterInput = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  rememberMe: boolean;
  homeCity?: string;
  avatarUrl?: string;
  bio?: string;
};

type AuthResponse = {
  user: CurrentUser;
};

type AuthContextValue = {
  user: CurrentUser | null;
  loading: boolean;
  authError: string | null;
  login: (input: LoginInput) => Promise<CurrentUser>;
  register: (input: RegisterInput) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<CurrentUser | null>;
  clearAuthError: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function authMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We could not reach Traveloop. Please try again.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    setLoading(true);

    try {
      const data = await apiRequest<AuthResponse>("/auth/me", { method: "GET" });
      setUser(data.user);
      setAuthError(null);
      return data.user;
    } catch (error) {
      setUser(null);

      if (!(error instanceof ApiError && error.status === 401)) {
        setAuthError(authMessage(error));
      }

      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (input: LoginInput) => {
    setAuthError(null);
    const data = await apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: input
    });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setAuthError(null);
    const data = await apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: input
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest<{ ok: boolean }>("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      authError,
      login,
      register,
      logout,
      refreshUser,
      clearAuthError: () => setAuthError(null)
    }),
    [authError, loading, login, logout, refreshUser, register, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}
