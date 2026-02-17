"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowRight, KeyRound } from "lucide-react";

export default function ResetPasswordForm() {
  const sp = useSearchParams();
  const router = useRouter();

  const token = (sp.get("token") ?? "").trim();
  const email = (sp.get("email") ?? "").trim();

  const [password, setPassword] = React.useState("");
  const [password2, setPassword2] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!token) {
      setErr("Missing token. Use the link from your email.");
      return;
    }
    if (password.length < 8) {
      setErr("Password must be at least 8 characters.");
      return;
    }
    if (password !== password2) {
      setErr("Passwords do not match.");
      return;
    }

    setLoading(true);

    const r = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, email, password }),
    });

    const j = await r.json().catch(() => ({} as any));
    if (!r.ok || !j.ok) {
      setErr(j?.error ?? "Reset failed");
      setLoading(false);
      return;
    }

    setDone(true);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="rx-container py-14">
        <div className="mx-auto max-w-md">
          <div className="rx-card p-8">
            <div className="rx-pill w-fit">
              <KeyRound size={16} /> Set new password
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
              Reset password
            </h1>

            <p className="rx-muted mt-2 text-sm">
              Choose a strong password to secure your account.
            </p>

            {!token && (
              <div className="mt-6 rx-card p-4">
                <div className="text-sm font-semibold">Missing token</div>
                <div className="rx-muted mt-1 text-xs">
                  Open this page from the reset link we emailed you.
                </div>
                <div className="mt-3">
                  <Link className="rx-btn rx-btn-ghost w-full" href="/auth/forgot-password">
                    Request a new link
                  </Link>
                </div>
              </div>
            )}

            {done ? (
              <div className="mt-6 space-y-3">
                <div className="rx-card p-4">
                  <div className="text-sm font-semibold">Password updated</div>
                  <div className="rx-muted mt-1 text-xs">
                    You can now sign in with your new password.
                  </div>
                </div>

                <button
                  className="rx-btn rx-btn-primary w-full"
                  type="button"
                  onClick={() => router.push("/auth/login")}
                >
                  Go to login <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <input
                  className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                  placeholder="New password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  disabled={!token}
                />

                <input
                  className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                  placeholder="Confirm new password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  disabled={!token}
                />

                {err && <div className="text-sm text-red-500">{err}</div>}

                <button className="rx-btn rx-btn-primary w-full" disabled={loading || !token} type="submit">
                  {loading ? "Updating..." : "Update password"} <ArrowRight size={16} />
                </button>

                <div className="rx-muted text-xs">
                  Back to{" "}
                  <Link className="text-[color:var(--gold2)] font-semibold" href="/auth/login">
                    sign in
                  </Link>
                </div>
              </form>
            )}
          </div>

          <div className="rx-muted mt-6 text-center text-xs">
            If your token expired, request a new reset link.
          </div>
        </div>
      </div>
    </div>
  );
}
