"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound } from "lucide-react";
import { useAuth } from "./AuthProvider";

export default function LoginForm({ nextUrl }: { nextUrl: string }) {
  const router = useRouter();
  const { refresh } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      setErr(j?.error || "Login failed");
      setLoading(false);
      return;
    }

    await refresh();
    router.push(nextUrl);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="rx-container py-14">
        <div className="mx-auto max-w-md">
          <div className="rx-card p-8">
            <div className="rx-pill w-fit">
              <KeyRound size={16} /> Secure access
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
              Sign in to RealChainX
            </h1>
            <p className="rx-muted mt-2 text-sm">
              Use your RealChainX account credentials.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <input
                className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />

              <input
                className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type="password"
                autoComplete="current-password"
              />

              {err && <div className="text-sm text-red-500">{err}</div>}

              <button className="rx-btn rx-btn-primary w-full" disabled={loading} type="submit">
                {loading ? "Signing in..." : "Sign in"} <ArrowRight size={16} />
              </button>

              <div className="flex items-center justify-between text-xs">
                <div className="rx-muted">
                  No account?{" "}
                  <Link
                    className="text-[color:var(--gold2)] font-semibold"
                    href={`/auth/register?next=${encodeURIComponent(nextUrl)}`}
                  >
                    Create one
                  </Link>
                </div>

                <Link className="text-[color:var(--gold2)] font-semibold" href="/auth/forgot-password">
                  Forgot password?
                </Link>
              </div>
            </form>
          </div>

          {/* <div className="rx-muted mt-6 text-center text-xs">
            Backend auth is now live (JWT + refresh cookie via your Express API).
          </div> */}
        </div>
      </div>
    </div>
  );
}
