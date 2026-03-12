import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MapPin, Shield, Sparkles, Wallet } from "lucide-react";

import { isAuthedServer } from "@/lib/auth-server";
import { CATALOG, TabKey } from "@/lib/catalog";
import ReserveWidget from "@/components/booking/ReserveWidget";
import ServiceImageCarousel from "@/components/dashboard/ServiceImageCarousel";

function isMongoId(id: string) {
  return /^[a-fA-F0-9]{24}$/.test(id);
}

function findItem(id: string) {
  const keys = Object.keys(CATALOG) as TabKey[];
  for (const k of keys) {
    const found = CATALOG[k].find((x) => x.id === id);
    if (found) return found;
  }
  return null;
}

function shortAddr(value?: string | null) {
  if (!value || !value.startsWith("0x") || value.length < 10) return value ?? "N/A";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

async function fetchService(id: string) {
  const base = process.env.BACKEND_API_URL ?? "http://localhost:4000";
  const r = await fetch(`${base}/api/services/${id}`, { cache: "no-store" });
  if (!r.ok) return null;
  return r.json();
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(`/dashboard/item/${id}`)}`);
  }

  // backend service (if mongo id)
  const svc = isMongoId(id) ? await fetchService(id) : null;

  // fallback demo item
  const demo = svc ? null : findItem(id);
  if (!svc && !demo) redirect("/dashboard");

  const title = svc ? String(svc.title) : demo!.title;
  const location = svc ? `Provider ${String(svc.providerAddress ?? "").slice(0, 6)}…` : demo!.location;
  const subtitle = svc ? String(svc.description ?? "").slice(0, 40) + "…" : demo!.subtitle;

  const images = Array.isArray(svc?.images) && svc.images.length > 0
    ? svc.images.map((value: unknown) => String(value ?? "")).filter((value: string) => value.trim().length > 0)
    : [demo ? demo.image : "/images/beograd.jpg"];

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
            <Link href="/dashboard" className="rx-btn rx-btn-ghost px-4 py-2" aria-label="Back to dashboard">
              <ArrowLeft size={16} /> Back
            </Link>

            <div className="hidden sm:block text-xs">
              <span className="rx-muted">Dashboard</span>
              <span className="rx-muted mx-2">/</span>
              <span className="font-semibold">{title}</span>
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
            <ServiceImageCarousel images={images} alt={title} />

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
                    {title}
                  </h1>

                  <div className="mt-2 flex items-center gap-2 text-white/85">
                    <MapPin size={16} className="shrink-0" />
                    <p className="text-sm sm:text-base">
                      {location} • {subtitle}
                    </p>
                  </div>
                </div>

                {/* Price box: demo if demo, otherwise show token pricing hint */}
                <div className="rx-card border-white/10 bg-black/25 backdrop-blur-xl p-4 sm:p-5">
                  <div className="text-xs text-white/70">{svc ? "Service provider" : "From"}</div>
                  <div className="mt-1 text-sm text-white/75">
                    {svc ? shortAddr(String(svc.providerAddress ?? "")) : demo?.priceEur}
                  </div>
                  <div className="mt-1 text-lg font-semibold text-[color:var(--gold)]">
                    {demo?.priceBtc ?? "On-chain checkout"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions + quick info */}
          <div className="p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Left */}
              <div className="lg:col-span-8">
                <div className="text-lg font-semibold font-display">Overview</div>
                <p className="rx-muted mt-2 text-sm leading-relaxed">
                  {svc
                    ? String(svc.description ?? "")
                    : "Premium listing experience with crypto-first checkout. This is a demo details view — connect real availability, policies, and booking actions later."}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["Instant reservation intent", "Partner-ready flow", "Clear pricing", "Mobile-first UX"].map((t) => (
                    <span key={t} className="rx-pill">
                      <Check size={16} /> {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right */}
              <div className="lg:col-span-4">
                {svc ? (
                  <ReserveWidget service={svc} />
                ) : (
                  <div className="rx-card p-5">
                    <div className="text-sm font-semibold">Next steps</div>
                    <div className="rx-muted mt-2 text-sm">
                      This is a demo item (not connected to backend). Create services in your backend to enable on-chain checkout.
                    </div>

                    <div className="mt-4 space-y-2.5">
                      <button className="rx-btn rx-btn-primary w-full" type="button">
                        Reserve now <ArrowRight size={16} />
                      </button>
                      <button className="rx-btn rx-btn-ghost w-full" type="button">
                        Contact partner
                      </button>
                    </div>
                  </div>
                )}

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
