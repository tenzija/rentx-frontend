"use client";

import * as React from "react";

export type AuthUser = {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  wallet_address?: string | null;
};

type User = AuthUser | null;

type AuthState = { authed: boolean; user: User; refresh: () => Promise<void> };

const USER_CACHE_KEY = "rentx_user_cache";

const AuthCtx = React.createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = React.useState(false);
  const [user, setUser] = React.useState<User>(null);

  React.useEffect(() => {
    try {
      const cached = window.localStorage.getItem(USER_CACHE_KEY);
      if (!cached) return;
      const parsed = JSON.parse(cached) as AuthUser | null;
      if (parsed && typeof parsed.email === "string") {
        setUser(parsed);
      }
    } catch {
      // ignore cache parse issues
    }
  }, []);

  const refresh = React.useCallback(async () => {
    const r = await fetch("/api/auth/me", { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { authed?: boolean; user?: AuthUser | null };
    const nextAuthed = Boolean(j.authed);
    setAuthed(nextAuthed);
    setUser((prev) => {
      if (j.user) {
        try {
          window.localStorage.setItem(USER_CACHE_KEY, JSON.stringify(j.user));
        } catch {
          // ignore storage failures
        }
        return j.user;
      }

      // Keep previously known profile if session is still authenticated
      // but /api/auth/me response lacks user payload.
      if (nextAuthed) return prev;

      try {
        window.localStorage.removeItem(USER_CACHE_KEY);
      } catch {
        // ignore storage failures
      }
      return null;
    });
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  return <AuthCtx.Provider value={{ authed, user, refresh }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = React.useContext(AuthCtx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
