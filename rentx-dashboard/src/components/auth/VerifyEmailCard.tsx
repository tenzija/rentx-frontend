"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, Mail } from "lucide-react";

type Status = "idle" | "verifying" | "success" | "error";

export default function VerifyEmailCard() {
  const sp = useSearchParams();
  const tokenFromUrl = (sp.get("token") ?? "").trim();

  const [status, setStatus] = React.useState<Status>(tokenFromUrl ? "verifying" : "idle");
  const [err, setErr] = React.useState<string | null>(null);

  const [email, setEmail] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    async function verify() {
      if (!tokenFromUrl) return;

      setStatus("verifying");
      setErr(null);

      const r = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: tokenFromUrl }),
      });

      const j = await r.json().catch(() => ({} as any));
      if (cancelled) return;

      if (!r.ok || !j.ok) {
        setStatus("error");
        setErr(j?.error ?? "Verification failed");
        return;
      }

      setStatus("success");
    }

    void verify();
    return () => {
      cancelled = true;
    };
  }, [tokenFromUrl]);

  async function resend(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setErr(null);
    setSent(false);

    const r = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });

    const j = await r.json().catch(() => ({} as any));
    if (!r.ok || !j.ok) {
      setErr(j?.error ?? "Failed to resend");
      setSending(false);
      return;
    }

    setSent(true);
    setSending(false);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="rx-container py-14">
        <div className="mx-auto max-w-md">
          <div className="rx-card p-8">
            <div className="rx-pill w-fit">
              <BadgeCheck size={16} /> Email verification
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
              Verify your email
            </h1>

            <p className="rx-muted mt-2 text-sm">
              {tokenFromUrl
                ? "We’re confirming your email now."
                : "Paste the link from your email, or resend a new verification email."}
            </p>

            {status === "verifying" && (
              <div className="mt-6 rx-card p-4">
                <div className="text-sm font-semibold">Verifying...</div>
                <div className="rx-muted mt-1 text-xs">One moment.</div>
              </div>
            )}

            {status === "success" && (
              <div className="mt-6 space-y-3">
                <div className="rx-card p-4">
                  <div className="text-sm font-semibold">Email verified</div>
                  <div className="rx-muted mt-1 text-xs">
                    You can now sign in and continue.
                  </div>
                </div>

                <Link className="rx-btn rx-btn-primary w-full" href="/auth/login">
                  Go to login <ArrowRight size={16} />
                </Link>
              </div>
            )}

            {status === "error" && (
              <div className="mt-6 rx-card p-4">
                <div className="text-sm font-semibold">Verification failed</div>
                <div className="rx-muted mt-1 text-xs">
                  {err ?? "The verification link may be invalid or expired."}
                </div>
              </div>
            )}

            {/* Resend block (always available when not actively verifying) */}
            {status !== "verifying" && (
              <div className="mt-6">
                <div className="rx-pill w-fit">
                  <Mail size={16} /> Resend email
                </div>

                <form onSubmit={resend} className="mt-4 space-y-4">
                  <input
                    className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                  />

                  {sent && (
                    <div className="rx-card p-4">
                      <div className="text-sm font-semibold">Sent</div>
                      <div className="rx-muted mt-1 text-xs">
                        If an account exists for <span className="font-semibold">{email}</span>, a verification email was sent.
                      </div>
                    </div>
                  )}

                  {err && <div className="text-sm text-red-500">{err}</div>}

                  <button className="rx-btn rx-btn-primary w-full" disabled={sending} type="submit">
                    {sending ? "Sending..." : "Resend verification"} <ArrowRight size={16} />
                  </button>

                  <div className="rx-muted text-xs">
                    Back to{" "}
                    <Link className="text-[color:var(--gold2)] font-semibold" href="/auth/login">
                      sign in
                    </Link>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="rx-muted mt-6 text-center text-xs">
            If links keep expiring, resend and open the newest email.
          </div>
        </div>
      </div>
    </div>
  );
}
