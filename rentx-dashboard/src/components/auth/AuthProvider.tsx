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

const AuthCtx = React.createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = React.useState(false);
  const [user, setUser] = React.useState<User>(null);

  const refresh = React.useCallback(async () => {
    const r = await fetch("/api/auth/me", { cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as { authed?: boolean; user?: AuthUser | null };
    setAuthed(Boolean(j.authed));
    setUser(j.user ?? null);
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
