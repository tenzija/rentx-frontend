import { Suspense } from "react";
import VerifyEmailCard from "@/components/auth/VerifyEmailCard";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[color:var(--bg)]">
          <div className="rx-container py-14">
            <div className="mx-auto max-w-md">
              <div className="rx-card p-8">
                <div className="rx-pill w-fit">Loading…</div>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight font-display">
                  Verify your email
                </h1>
                <p className="rx-muted mt-2 text-sm">Opening verification link…</p>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <VerifyEmailCard />
    </Suspense>
  );
}
