"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { User } from "@/types";

interface StoredAuth {
  token: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, company?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("helpdesk_auth");
      if (raw) {
        const parsed: StoredAuth = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage on mount
        setUser(parsed.user);
      }
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  const persist = useCallback((auth: StoredAuth) => {
    localStorage.setItem("helpdesk_auth", JSON.stringify(auth));
    setUser(auth.user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.post<{ access_token: string; user: User }>("/auth/login", { email, password });
      persist({ token: res.access_token, user: res.user });
    },
    [persist]
  );

  const register = useCallback(
    async (email: string, password: string, fullName: string, company?: string) => {
      const res = await api.post<{ access_token: string; user: User }>("/auth/register", {
        email,
        password,
        full_name: fullName,
        company,
      });
      persist({ token: res.access_token, user: res.user });
    },
    [persist]
  );

  const logout = useCallback(() => {
    localStorage.removeItem("helpdesk_auth");
    setUser(null);
    window.location.href = "/login";
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
