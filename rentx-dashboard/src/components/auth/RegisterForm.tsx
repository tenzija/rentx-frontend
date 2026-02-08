"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, UserPlus } from "lucide-react";
import { useAuth } from "./AuthProvider";

export default function RegisterForm({ nextPath = "/dashboard" }: { nextPath?: string }) {
  const router = useRouter();
  const next = nextPath;
  const { refresh } = useAuth();

  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr(null);

    const r = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      setErr(j?.error || "Register failed");
      setLoading(false);
      return;
    }

    await refresh();
    router.push(next);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="rx-container py-14">
        <div className="mx-auto max-w-md">
          <div className="rx-card p-8">
            <div className="rx-pill w-fit">
              <UserPlus size={16} /> Join RentX
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
              Create your account
            </h1>
            <p className="rx-muted mt-2 text-sm">
              Unlock full listings, pricing, flights, and activities.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <input
                className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              {err && <div className="text-sm text-red-500">{err}</div>}

              <button className="rx-btn rx-btn-primary w-full" disabled={loading} type="submit">
                {loading ? "Creating..." : "Create account"} <ArrowRight size={16} />
              </button>

              <div className="rx-muted text-xs">
                Already have an account?{" "}
                <Link
                  className="text-[color:var(--gold2)] font-semibold"
                  href={`/auth/login?next=${encodeURIComponent(next)}`}
                >
                  Sign in
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
