import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MapPin, Shield, Sparkles, Wallet } from "lucide-react";

import { isAuthedServer } from "@/lib/auth-server";
import { CATALOG, TabKey } from "@/lib/catalog";

function findItem(id: string) {
  const keys = Object.keys(CATALOG) as TabKey[];
  for (const k of keys) {
    const found = CATALOG[k].find((x) => x.id === id);
    if (found) return found;
  }
  return null;
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(`/dashboard/item/${id}`)}`);
  }

  const item = findItem(id);
  if (!item) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      {/* Background glow (match dashboard) */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 15% 10%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(200,155,44,0.12), transparent 60%)",
        }}
      />

      <div className="rx-container py-8 sm:py-10">
        {/* Top row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="rx-btn rx-btn-ghost px-4 py-2"
              aria-label="Back to dashboard"
            >
              <ArrowLeft size={16} /> Back
            </Link>

            <div className="hidden sm:block text-xs">
              <span className="rx-muted">Dashboard</span>
              <span className="rx-muted mx-2">/</span>
              <span className="font-semibold">{item.title}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rx-pill">
              <Shield size={16} /> Verified pick
            </span>
            <span className="rx-pill">
              <Wallet size={16} /> Crypto-ready
            </span>
          </div>
        </div>

        {/* Hero card */}
        <div className="rx-card mt-6 overflow-hidden">
          <div className="relative aspect-[16/8] md:aspect-[16/6] overflow-hidden">
            <Image
              src={item.image}
              alt={item.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 80vw"
              className="object-cover"
            />

            {/* Overlay */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(to top, rgba(0,0,0,0.72), rgba(0,0,0,0.08)), radial-gradient(900px circle at 25% 20%, rgba(242,201,76,0.18), transparent 55%)",
              }}
            />

            <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="rx-pill w-fit text-white/90 border-white/15 bg-black/25">
                    <Sparkles size={16} /> Balkan Picks
                  </div>

                  <h1 className="mt-3 text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight font-display text-white">
                    {item.title}
                  </h1>

                  <div className="mt-2 flex items-center gap-2 text-white/85">
                    <MapPin size={16} className="shrink-0" />
                    <p className="text-sm sm:text-base">
                      {item.location} • {item.subtitle}
                    </p>
                  </div>
                </div>

                {/* Price */}
                <div className="rx-card border-white/10 bg-black/25 backdrop-blur-xl p-4 sm:p-5">
                  <div className="text-xs text-white/70">From</div>
                  <div className="mt-1 text-sm text-white/75">{item.priceEur}</div>
                  <div className="mt-1 text-lg font-semibold text-[color:var(--gold)]">
                    {item.priceBtc}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions + quick info */}
          <div className="p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left column */}
              <div className="lg:col-span-8">
                <div className="text-lg font-semibold font-display">Overview</div>
                <p className="rx-muted mt-2 text-sm leading-relaxed">
                  Premium listing experience with crypto-first checkout. This is a demo details view —
                  connect real availability, policies, and booking actions later.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["Instant reservation intent", "Partner-ready flow", "Clear pricing", "Mobile-first UX"].map((t) => (
                    <span key={t} className="rx-pill">
                      <Check size={16} /> {t}
                    </span>
                  ))}
                </div>

                {/* Detail grid */}
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rx-card p-5">
                    <div className="text-sm font-semibold">What’s included</div>
                    <ul className="mt-3 space-y-2 text-sm">
                      {["Secure checkout flow", "Booking timeline status", "Partner verification badge"].map((t) => (
                        <li key={t} className="flex items-start gap-2">
                          <span
                            className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full"
                            style={{
                              background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                              color: "#0A0A0B",
                            }}
                          >
                            <Check size={14} />
                          </span>
                          <span className="rx-muted">{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rx-card p-5">
                    <div className="text-sm font-semibold">Policies (placeholder)</div>
                    <div className="rx-muted mt-3 text-sm leading-relaxed">
                      Add cancellation windows, deposit rules, and local requirements here.
                      Keep it calm and transparent — trust wins.
                    </div>
                    <div className="mt-4 text-xs rx-muted">
                      Tip: store these per item in your catalog schema later.
                    </div>
                  </div>
                </div>
              </div>

              {/* Right column */}
              <div className="lg:col-span-4">
                <div className="rx-card p-5">
                  <div className="text-sm font-semibold">Next steps</div>
                  <div className="rx-muted mt-2 text-sm">
                    Choose an action to continue. (UI only for now)
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <button className="rx-btn rx-btn-primary w-full" type="button">
                      Reserve now <ArrowRight size={16} />
                    </button>
                    <button className="rx-btn rx-btn-ghost w-full" type="button">
                      Contact partner
                    </button>
                    <button className="rx-btn rx-btn-ghost w-full" type="button">
                      Share
                    </button>
                  </div>

                  <div className="mt-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/50 p-4">
                    <div className="text-xs font-semibold">Payment options</div>
                    <div className="rx-muted mt-2 text-xs">
                      USDC • ETH • BTC (demo)
                    </div>
                  </div>
                </div>

                <div className="mt-4 rx-card p-5">
                  <div className="text-sm font-semibold">Location note</div>
                  <div className="rx-muted mt-2 text-sm">
                    Add a map embed or neighborhood highlights here later.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom back link */}
        <div className="mt-6">
          <Link className="rx-pill hover:opacity-100 opacity-90" href="/dashboard">
            <ArrowLeft size={16} /> Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
