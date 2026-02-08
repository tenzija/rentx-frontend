"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  LogOut,
  Search,
  Sun,
  Moon,
  LayoutGrid,
  Home,
  Building2,
  Plane,
  Ticket,
} from "lucide-react";
import { useTheme } from "next-themes";
import Image from "next/image";
import { CATALOG, TabKey, CatalogItem } from "@/lib/catalog";
import { useAuth } from "@/components/auth/AuthProvider";
import { useRouter } from "next/navigation";

const tabs: Array<{ key: TabKey; label: string; icon: React.ElementType }> = [
  { key: "buy", label: "Buy", icon: Building2 },
  { key: "rent_daily", label: "Rent (Daily)", icon: Home },
  { key: "rent_monthly", label: "Rent (Monthly)", icon: Home },
  { key: "flights", label: "Flights", icon: Plane },
  { key: "activities", label: "Activities", icon: Ticket },
];

export default function DashboardShell({
  initialAuthed,
}: {
  initialAuthed: boolean;
}) {
  const router = useRouter();
  const { authed, refresh } = useAuth();
  const effectiveAuthed = authed || initialAuthed;

  const [active, setActive] = React.useState<TabKey>("buy");
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const activeTab = tabs.find((t) => t.key === active);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refresh();
    router.push("/dashboard");
  }

  function onSelectItem(it: CatalogItem) {
    if (!effectiveAuthed) {
      router.push(
        `/auth/login?next=${encodeURIComponent(`/dashboard/item/${it.id}`)}`
      );
      return;
    }
    router.push(`/dashboard/item/${it.id}`);
  }

  function toggleTheme() {
    const next = mounted && theme === "dark" ? "light" : "dark";
    setTheme(next);
  }

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      {/* Background glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 15% 10%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(200,155,44,0.12), transparent 60%)",
        }}
      />

      {/* Full-width app shell */}
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {/* Sidebar: flush-left + full height */}
        <aside className="w-full shrink-0 border-b border-[color:var(--border)] bg-[color:var(--surface)]/60 backdrop-blur-xl lg:h-screen lg:w-[300px] lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col p-5">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div
                className="grid h-10 w-10 place-items-center rounded-2xl"
                style={{
                  background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                  color: "#0A0A0B",
                }}
              >
                <LayoutGrid size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold font-display">RentX</div>
                <div className="rx-muted text-xs">Dashboard</div>
              </div>
            </div>

            {/* Nav */}
            <div className="mt-5 space-y-2">
              {tabs.map((t) => {
                const Icon = t.icon;
                const isActive = active === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setActive(t.key)}
                    className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                      isActive
                        ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                        : "hover:bg-[color:var(--bg)]/40"
                    }`}
                    type="button"
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} className="shrink-0" />
                      <span className="font-semibold">{t.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Push lock box to bottom */}
            <div className="mt-auto pt-5">
              {!effectiveAuthed && (
                <div className="rx-card p-4">
                  <div className="text-sm font-semibold">Locked content</div>
                  <div className="rx-muted mt-1 text-xs">
                    Log in to view exact pricing, availability, and booking flows.
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link
                      className="rx-btn rx-btn-primary w-full"
                      href="/auth/login"
                    >
                      Login <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right side: header full width + scrollable content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header: full width (no container max width) */}
          <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--bg)]/70 backdrop-blur-xl">
            <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xl font-semibold font-display">
                  {activeTab?.label}
                </div>
                <div className="rx-muted text-sm">
                  Curated options across the Balkan peninsula
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2">
                  <Search size={16} className="rx-muted" />
                  <input
                    className="bg-transparent text-sm outline-none placeholder:text-[color:var(--muted)]"
                    placeholder="Search (demo)"
                  />
                </div>

                <button
                  className="rx-btn rx-btn-ghost px-4"
                  onClick={toggleTheme}
                  type="button"
                  aria-label="Toggle theme"
                >
                  {mounted && theme === "dark" ? (
                    <Sun size={16} />
                  ) : (
                    <Moon size={16} />
                  )}
                </button>

                {!effectiveAuthed ? (
                  <>
                    <Link className="rx-btn rx-btn-ghost" href="/auth/login">
                      Login
                    </Link>
                    <Link className="rx-btn rx-btn-primary" href="/auth/register">
                      Register <ArrowRight size={16} />
                    </Link>
                  </>
                ) : (
                  <button
                    className="rx-btn rx-btn-ghost"
                    onClick={logout}
                    type="button"
                  >
                    Logout <LogOut size={16} />
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex-1 px-6 py-6">
            <motion.div
              className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              key={active}
            >
              {CATALOG[active].map((it) => (
                <button
                  key={it.id}
                  onClick={() => onSelectItem(it)}
                  className="rx-card group overflow-hidden text-left"
                  type="button"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={it.image}
                      alt={it.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />

                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to top, rgba(0,0,0,0.65), rgba(0,0,0,0.05)), radial-gradient(600px circle at 30% 20%, rgba(242,201,76,0.18), transparent 55%)",
                      }}
                    />

                    {!effectiveAuthed && (
                      <div className="absolute inset-0 grid place-items-center">
                        <div className="rx-card px-4 py-3 backdrop-blur-xl">
                          <div className="text-sm font-semibold">
                            Sign in to view details
                          </div>
                          <div className="rx-muted text-xs">
                            Pricing • availability • booking
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="text-base font-semibold text-white">
                        {it.title}
                      </div>
                      <div className="text-xs text-white/80">
                        {it.location} • {it.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="rx-pill">Balkan Picks</span>

                      {effectiveAuthed ? (
                        <div className="text-right text-sm">
                          <div className="rx-muted">{it.priceEur}</div>
                          <div className="font-semibold text-[color:var(--gold)]">
                            {it.priceBtc}
                          </div>
                        </div>
                      ) : (
                        <div className="text-right text-sm">
                          <div className="rx-muted">€ —</div>
                          <div className="rx-muted">BTC —</div>
                        </div>
                      )}
                    </div>

                    <div className="rx-muted mt-3 text-xs">
                      Click to {effectiveAuthed ? "open details" : "login and unlock"}
                    </div>
                  </div>
                </button>
              ))}
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
}
