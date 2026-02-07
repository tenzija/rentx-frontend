"use client";

import * as React from "react";

type AuthState = { authed: boolean; refresh: () => Promise<void> };

const AuthCtx = React.createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const r = await fetch("/api/auth/me", { cache: "no-store" });
    const j = (await r.json()) as { authed: boolean };
    setAuthed(Boolean(j.authed));
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  return <AuthCtx.Provider value={{ authed, refresh }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = React.useContext(AuthCtx);
  if (!v) throw new Error("useAuth must be used within AuthProvider");
  return v;
}
