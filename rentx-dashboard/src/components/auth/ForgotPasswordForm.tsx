"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

export default function ForgotPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    const r = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const j = await r.json().catch(() => ({} as any));
    if (!r.ok || !j.ok) {
      setErr(j?.error ?? "Request failed");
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
              <Mail size={16} /> Password reset
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
              Forgot your password?
            </h1>

            <p className="rx-muted mt-2 text-sm">
              Enter your email and we’ll send you a reset link.
            </p>

            {done ? (
              <div className="mt-6 space-y-3">
                <div className="rx-card p-4">
                  <div className="text-sm font-semibold">Check your inbox</div>
                  <div className="rx-muted mt-1 text-xs">
                    If an account exists for <span className="font-semibold">{email}</span>, a reset link was sent.
                  </div>
                </div>

                <Link className="rx-btn rx-btn-primary w-full" href="/auth/login">
                  Back to login <ArrowRight size={16} />
                </Link>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <input
                  className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />

                {err && <div className="text-sm text-red-500">{err}</div>}

                <button className="rx-btn rx-btn-primary w-full" disabled={loading} type="submit">
                  {loading ? "Sending..." : "Send reset link"} <ArrowRight size={16} />
                </button>

                <div className="rx-muted text-xs">
                  Remembered it?{" "}
                  <Link className="text-[color:var(--gold2)] font-semibold" href="/auth/login">
                    Sign in
                  </Link>
                </div>
              </form>
            )}
          </div>

          <div className="rx-muted mt-6 text-center text-xs">
            For security, we don’t confirm whether an email is registered.
          </div>
        </div>
      </div>
    </div>
  );
}
