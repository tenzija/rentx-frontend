"use client";

import * as React from "react";
import {
  type AuthUserProfile,
  sanitizeAuthUserProfile,
} from "@/lib/auth";

export type AuthUser = AuthUserProfile;

type User = AuthUser | null;

type AuthState = { authed: boolean; user: User; refresh: () => Promise<void> };

const USER_CACHE_KEY = "rentx_user_cache";

const AuthCtx = React.createContext<AuthState | null>(null);

function readCachedUser(): User {
  if (typeof window === "undefined") return null;

  try {
    const cached = window.localStorage.getItem(USER_CACHE_KEY);
    if (!cached) return null;
    return sanitizeAuthUserProfile(JSON.parse(cached));
  } catch {
    return null;
  }
}

function writeCachedUser(user: User) {
  if (typeof window === "undefined") return;
  try {
    if (user) {
      window.localStorage.setItem(USER_CACHE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(USER_CACHE_KEY);
    }
  } catch {
    // ignore storage failures
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = React.useState(false);
  const [user, setUser] = React.useState<User>(null);

  React.useEffect(() => {
    const cached = readCachedUser();
    if (cached) setUser(cached);
  }, []);

  const refresh = React.useCallback(async () => {
    const r = await fetch("/api/auth/me", { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { authed?: boolean; user?: AuthUser | null };
    const nextAuthed = Boolean(j.authed);
    const nextUser = sanitizeAuthUserProfile(j.user ?? null);

    setAuthed(nextAuthed);
    setUser((prev) => {
      if (nextUser) {
        writeCachedUser(nextUser);
        return nextUser;
      }

      // Keep previously known profile if session is still authenticated
      // but /api/auth/me response lacks user payload.
      if (nextAuthed) return prev;

      writeCachedUser(null);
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
