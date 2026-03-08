"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ethers } from "ethers";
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
  ChevronDown,
  ChevronUp,
  X,
  User,
  LayoutDashboard,
} from "lucide-react";
import { useTheme } from "next-themes";
import Image from "next/image";
import type { TabKey, CatalogItem } from "@/lib/catalog";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const LABELS: Record<TabKey, string> = {
  buy: "Buy",
  rent_daily: "Rent (Daily)",
  rent_monthly: "Rent (Monthly)",
  flights: "Flights",
  activities: "Activities",
};

type BackendService = {
  _id?: string;
  serviceType?: number;
  title?: string;
  description?: string;
  providerAddress?: string;
  images?: string[];
  pricing?: Array<{ paymentToken: string; amountPerUnit: string }>;
};

type TokenMeta = {
  label: string;
  decimals: number;
};

const ERC20_META_ABI = [
  "function name() view returns (string)",
  "function decimals() view returns (uint8)",
] as const;
const IMAGE_VIEW_URL_REFRESH_INTERVAL_MS = 8 * 60 * 1000;
const IMAGE_ERROR_REFRESH_THROTTLE_MS = 30 * 1000;

function tabForServiceType(serviceType?: number): TabKey | null {
  switch (serviceType) {
    case 0: return "buy";
    case 1: return "rent_daily";
    case 2: return "rent_monthly";
    case 3: return "flights";
    case 4: return "activities";
    default: return null;
  }
}

function fallbackImageForTab(tab: TabKey) {
  switch (tab) {
    case "buy": return "/images/beograd.jpg";
    case "rent_daily": return "/images/ns.jpg";
    case "rent_monthly": return "/images/beograd2.jpg";
    case "flights": return "/images/flight.jpg";
    case "activities": return "/images/activity.jpg";
  }
}

function tabFromSearchParam(value: string | null): TabKey {
  switch (value) {
    case "buy":
    case "rent_daily":
    case "rent_monthly":
    case "flights":
    case "activities":
      return value;
    default:
      return "buy";
  }
}

function pageFromSearchParam(value: string | null): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.floor(parsed);
}

function shortAddr(a: string) {
  if (!a?.startsWith("0x") || a.length < 10) return a ?? "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function normalizeTokenAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^0x0+$/i.test(raw)) return ethers.ZeroAddress;
  if (ethers.isAddress(raw)) return ethers.getAddress(raw);
  return raw;
}

function getInjectedEip1193Provider(): ethers.Eip1193Provider | null {
  const ethereum = (window as Window & { ethereum?: unknown }).ethereum;
  if (!ethereum || typeof ethereum !== "object") return null;
  if (!("request" in ethereum) || typeof (ethereum as { request?: unknown }).request !== "function") {
    return null;
  }
  return ethereum as ethers.Eip1193Provider;
}

function formatAmountPerUnit(rawAmount?: string, decimals = 18) {
  const raw = String(rawAmount ?? "").trim();
  if (!/^\d+$/.test(raw)) return raw || "—";
  try {
    return ethers.formatUnits(BigInt(raw), decimals);
  } catch {
    return raw;
  }
}

export default function DashboardShell({ initialAuthed }: { initialAuthed: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { authed, user, refresh } = useAuth();
  const effectiveAuthed = authed || initialAuthed;

  const active = tabFromSearchParam(searchParams.get("tab"));
  const normalizedPage = pageFromSearchParam(searchParams.get("page"));
  const listViewportRef = React.useRef<HTMLDivElement | null>(null);
  const [itemsPerPage, setItemsPerPage] = React.useState(1);

  const buildDashboardHref = React.useCallback((tab: TabKey, page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "buy") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }

    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }

    const nextQuery = params.toString();
    return nextQuery ? `${pathname}?${nextQuery}` : pathname;
  }, [pathname, searchParams]);

  const setActiveTab = React.useCallback((tab: TabKey) => {
    router.replace(buildDashboardHref(tab, 1), { scroll: false });
  }, [buildDashboardHref, router]);

  // Search
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();

  // Theme
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  // Mobile sidebar dropdown
  const [mobileNavOpen, setMobileNavOpen] = React.useState(true);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDivElement | null>(null);

  // Rent grouping
  const [rentOpen, setRentOpen] = React.useState(
    active === "rent_daily" || active === "rent_monthly"
  );

  React.useEffect(() => {
    if (active === "rent_daily" || active === "rent_monthly") setRentOpen(true);
  }, [active]);

  React.useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!userMenuRef.current) return;
      if (!userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setUserMenuOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const activeLabel = LABELS[active];

  const [remoteItems, setRemoteItems] = React.useState<CatalogItem[]>([]);
  const [servicesLoading, setServicesLoading] = React.useState(true);
  const tokenMetaCacheRef = React.useRef<Record<string, TokenMeta>>({});
  const mountedRef = React.useRef(true);
  const servicesRefreshInFlightRef = React.useRef(false);
  const lastImageErrorRefreshAtRef = React.useRef(0);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadServices = React.useCallback(
    async (options?: { showLoading?: boolean; clearOnError?: boolean }) => {
      const showLoading = Boolean(options?.showLoading);
      const clearOnError = options?.clearOnError !== false;

      if (servicesRefreshInFlightRef.current) return;
      servicesRefreshInFlightRef.current = true;

      try {
        if (showLoading && mountedRef.current) setServicesLoading(true);

        const r = await fetch("/api/services", { cache: "no-store" });
        const j = await r.json().catch(() => ({}));

        const itemsFromBackend = Array.isArray(j.items) ? j.items : [];
        const nextTokenMeta: Record<string, TokenMeta> = { ...tokenMetaCacheRef.current };
        const tokensToResolve = new Set<string>();

        for (const service of itemsFromBackend) {
          const firstPricing = Array.isArray(service.pricing) && service.pricing.length > 0 ? service.pricing[0] : null;
          const token = normalizeTokenAddress(firstPricing?.paymentToken);
          if (!token || nextTokenMeta[token]) continue;

          if (token === ethers.ZeroAddress) {
            nextTokenMeta[token] = { label: "Native", decimals: 18 };
            continue;
          }

          if (ethers.isAddress(token)) {
            tokensToResolve.add(token);
          }
        }

        if (tokensToResolve.size > 0) {
          const ethereum = getInjectedEip1193Provider();
          const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "";
          const provider =
            ethereum
              ? new ethers.BrowserProvider(ethereum)
              : rpcUrl
              ? new ethers.JsonRpcProvider(rpcUrl)
              : null;

          if (provider) {
            await Promise.all(
              Array.from(tokensToResolve).map(async (token) => {
                try {
                  const contract = new ethers.Contract(token, ERC20_META_ABI, provider);
                  const [nameRaw, decimalsRaw] = await Promise.all([contract.name(), contract.decimals()]);
                  const name = String(nameRaw ?? "").trim();
                  const decimals = Number(decimalsRaw);
                  nextTokenMeta[token] = {
                    label: name || shortAddr(token),
                    decimals: Number.isFinite(decimals) ? decimals : 18,
                  };
                } catch {
                  nextTokenMeta[token] = { label: shortAddr(token), decimals: 18 };
                }
              })
            );
          } else {
            for (const token of tokensToResolve) {
              nextTokenMeta[token] = { label: shortAddr(token), decimals: 18 };
            }
          }
        }

        tokenMetaCacheRef.current = nextTokenMeta;

        const mapped: CatalogItem[] = itemsFromBackend.flatMap((s: BackendService) => {
          const itemTab = tabForServiceType(Number(s.serviceType));
          if (!itemTab) return [];

          const firstPricing = Array.isArray(s.pricing) && s.pricing.length > 0 ? s.pricing[0] : null;
          const token = normalizeTokenAddress(firstPricing?.paymentToken);
          const tokenMeta = nextTokenMeta[token];
          const tokenLabel =
            tokenMeta?.label ?? (token === ethers.ZeroAddress ? "Native" : ethers.isAddress(token) ? shortAddr(token) : "—");
          const formattedAmount = formatAmountPerUnit(firstPricing?.amountPerUnit, tokenMeta?.decimals ?? 18);

          return {
            id: String(s._id),
            kind: itemTab,
            title: String(s.title ?? "Untitled"),
            location: `Provider ${shortAddr(String(s.providerAddress ?? ""))}`,
            subtitle: String(s.description ?? "").slice(0, 30) + (String(s.description ?? "").length > 30 ? "…" : ""),
            image: Array.isArray(s.images) && s.images[0] ? String(s.images[0]) : fallbackImageForTab(itemTab),
            priceEur: firstPricing ? `${formattedAmount} units` : "—",
            priceBtc: firstPricing ? tokenLabel : "—",
          };
        });

        if (mountedRef.current) {
          setRemoteItems(mapped);
        }
      } catch {
        if (mountedRef.current && clearOnError) {
          setRemoteItems([]);
        }
      } finally {
        if (mountedRef.current && showLoading) {
          setServicesLoading(false);
        }
        servicesRefreshInFlightRef.current = false;
      }
    },
    []
  );

  const refreshImageUrls = React.useCallback(() => {
    const now = Date.now();
    if (now - lastImageErrorRefreshAtRef.current < IMAGE_ERROR_REFRESH_THROTTLE_MS) {
      return;
    }
    lastImageErrorRefreshAtRef.current = now;
    void loadServices({ showLoading: false, clearOnError: false });
  }, [loadServices]);

  React.useEffect(() => {
    void loadServices({ showLoading: true, clearOnError: true });

    const intervalId = window.setInterval(() => {
      void loadServices({ showLoading: false, clearOnError: false });
    }, IMAGE_VIEW_URL_REFRESH_INTERVAL_MS);

    function onVisible() {
      if (document.visibilityState === "visible") {
        void loadServices({ showLoading: false, clearOnError: false });
      }
    }

    function onFocus() {
      void loadServices({ showLoading: false, clearOnError: false });
    }

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [loadServices]);

  const baseItems = React.useMemo(() => remoteItems.filter((item) => item.kind === active), [remoteItems, active]);

  const filteredItems = React.useMemo(() => {
    if (!q) return baseItems;
    return baseItems.filter((it) => {
      const hay = [
        it.title,
        it.location,
        it.subtitle,
        it.priceEur,
        it.priceBtc,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return hay.includes(q);
    });
  }, [baseItems, q]);

  React.useEffect(() => {
    function recalculateItemsPerPage() {
      const viewport = listViewportRef.current;
      if (!viewport) return;

      const sampleCard = viewport.querySelector<HTMLElement>("[data-page-card]");
      const width = window.innerWidth;
      if (width < 768) {
        setItemsPerPage(mobileNavOpen ? 1 : 2);
        return;
      }
      const viewportHeight = viewport.clientHeight;
      const sampleCardHeight =
        sampleCard?.getBoundingClientRect().height ?? (width >= 1280 ? 210 : width >= 768 ? 260 : 250);
      const gap = width >= 768 ? 16 : 14;
      const columns = width >= 1280 ? 3 : width >= 768 ? 2 : 1;
      const rowHeight = sampleCardHeight + gap;
      const rows = Math.max(1, Math.floor((viewportHeight + gap) / rowHeight));
      setItemsPerPage(Math.max(2, rows * columns));
    }

    recalculateItemsPerPage();
    window.addEventListener("resize", recalculateItemsPerPage);
    return () => window.removeEventListener("resize", recalculateItemsPerPage);
  }, [active, filteredItems.length, mobileNavOpen]);

  const totalPages = React.useMemo(() => {
    return Math.max(1, Math.ceil(filteredItems.length / Math.max(1, itemsPerPage)));
  }, [filteredItems.length, itemsPerPage]);

  const safePage = Math.min(normalizedPage, totalPages);

  React.useEffect(() => {
    if (normalizedPage === safePage) return;
    router.replace(buildDashboardHref(active, safePage), { scroll: false });
  }, [active, buildDashboardHref, normalizedPage, router, safePage]);

  const pageStart = (safePage - 1) * Math.max(1, itemsPerPage);
  const pageEnd = pageStart + Math.max(1, itemsPerPage);
  const visibleItems = React.useMemo(() => filteredItems.slice(pageStart, pageEnd), [filteredItems, pageEnd, pageStart]);

  const pageLinks = React.useMemo(() => {
    if (totalPages <= 1) return [1];
    const pages = new Set<number>([1, totalPages, safePage - 1, safePage, safePage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  }, [safePage, totalPages]);

  function pageHref(page: number) {
    return buildDashboardHref(active, Math.max(1, page));
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUserMenuOpen(false);
    await refresh();
    router.push("/dashboard");
  }

  function onSelectItem(it: CatalogItem) {
    if (!effectiveAuthed) {
      router.push(`/auth/login?next=${encodeURIComponent(`/dashboard/item/${it.id}`)}`);
      return;
    }
    router.push(`/dashboard/item/${it.id}`);
  }

  function toggleTheme() {
    const next = mounted && theme === "dark" ? "light" : "dark";
    setTheme(next);
  }

  const role = String(user?.role ?? "").toUpperCase();
  const showClientDashboard = role === "CLIENT";
  const userEmail = user?.email ?? "Account";

  return (
    <div className="min-h-screen overflow-y-auto bg-[color:var(--bg)] lg:h-screen lg:overflow-hidden">
      {/* Background glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 15% 10%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(200,155,44,0.12), transparent 60%)",
        }}
      />

      {/* App shell */}
      <div className="flex min-h-screen w-full flex-col overflow-visible lg:h-screen lg:overflow-hidden lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-[color:var(--border)] bg-[color:var(--surface)]/60 backdrop-blur-xl lg:h-screen lg:w-[260px] lg:overflow-y-auto xl:w-[300px] lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col px-3 py-4">
            {/* Brand + mobile dropdown toggle */}
            <div className="flex items-center justify-between gap-3">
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
                  <div className="text-sm font-semibold font-display">RealChainX</div>
                  <div className="rx-muted text-xs">Dashboard</div>
                </div>
              </div>

              {/* Only on mobile/small screens */}
              <button
                type="button"
                className="rx-btn rx-btn-ghost px-3 py-2 lg:hidden"
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-label={mobileNavOpen ? "Collapse menu" : "Expand menu"}
              >
                {mobileNavOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
            </div>

            {/* Dropdown area (mobile collapsible, desktop always open) */}
            <div
              className={[
                "overflow-hidden transition-[max-height,opacity] duration-300 ease-out",
                mobileNavOpen ? "max-h-[520px] opacity-100" : "max-h-0 opacity-0 lg:max-h-none lg:opacity-100",
                "lg:max-h-none lg:opacity-100",
              ].join(" ")}
            >
              {/* Nav */}
              <div className="mt-4 space-y-2.5 px-2">
                {/* Buy */}
                <button
                  onClick={() => setActiveTab("buy")}
                  className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                    active === "buy"
                      ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                      : "hover:bg-[color:var(--bg)]/40"
                  }`}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <Building2 size={18} className="shrink-0" />
                    <span className="font-semibold">Buy</span>
                  </div>
                </button>

                {/* Rent group */}
                <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/10 p-1">
                  {/* IMPORTANT:
                      - Rent parent does NOT get the ring when a submenu item is active.
                      - Only shows a subtle background when rent section is open/hovered.
                  */}
                  <button
                    type="button"
                    onClick={() => setRentOpen((v) => !v)}
                    className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                      rentOpen
                        ? "bg-[color:var(--bg)]/40"
                        : "hover:bg-[color:var(--bg)]/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Home size={18} className="shrink-0" />
                        <span className="font-semibold">Rent</span>
                      </div>
                      {rentOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </div>
                  </button>

                  {/* Submenu */}
                  <div
                    className={[
                      "grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out",
                      rentOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                      rentOpen ? "pointer-events-auto" : "pointer-events-none",
                    ].join(" ")}
                  >
                    <div
                      className={[
                        "min-h-0 space-y-2",
                        // ✅ Only add padding when open (removes the nasty bottom space when closed)
                        rentOpen ? "px-2 pb-1.5 pt-1.5" : "px-0 pb-0 pt-0",
                      ].join(" ")}
                    >
                      <button
                        onClick={() => setActiveTab("rent_daily")}
                        className={`w-full rounded-2xl px-3 py-2.5 text-left text-sm transition ${
                          active === "rent_daily"
                            ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                            : "hover:bg-[color:var(--bg)]/40"
                        }`}
                        type="button"
                      >
                        <div className="flex items-center gap-3">
                          <Home size={16} className="shrink-0 opacity-80" />
                          <span className="font-semibold">Daily</span>
                        </div>
                      </button>

                      <button
                        onClick={() => setActiveTab("rent_monthly")}
                        className={`w-full rounded-2xl px-3 py-2.5 text-left text-sm transition ${
                          active === "rent_monthly"
                            ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                            : "hover:bg-[color:var(--bg)]/40"
                        }`}
                        type="button"
                      >
                        <div className="flex items-center gap-3">
                          <Home size={16} className="shrink-0 opacity-80" />
                          <span className="font-semibold">Monthly</span>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Flights */}
                <button
                  onClick={() => setActiveTab("flights")}
                  className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                    active === "flights"
                      ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                      : "hover:bg-[color:var(--bg)]/40"
                  }`}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <Plane size={18} className="shrink-0" />
                    <span className="font-semibold">Flights</span>
                  </div>
                </button>

                {/* Activities */}
                <button
                  onClick={() => setActiveTab("activities")}
                  className={`w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                    active === "activities"
                      ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]"
                      : "hover:bg-[color:var(--bg)]/40"
                  }`}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <Ticket size={18} className="shrink-0" />
                    <span className="font-semibold">Activities</span>
                  </div>
                </button>
              </div>

              {/* Locked box */}
              <div className="pt-4 px-1">
                {!effectiveAuthed && (
                  <div className="rx-card p-4">
                    <div className="text-sm font-semibold">Locked content</div>
                    <div className="rx-muted mt-1 text-xs">
                      Log in to view exact pricing, availability, and booking flows.
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link className="rx-btn rx-btn-primary w-full" href="/auth/login">
                        Login <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Keep spacing on desktop */}
            <div className="mt-auto hidden lg:block" />
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
          {/* Header */}
          <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--bg)]/70 backdrop-blur-xl">
            <div className="px-4 py-3 sm:px-6 sm:py-4">
              {/* Wrapper:
                  - Mobile: stacked (title/actions, then search)
                  - Large: everything inline in one row
              */}
              <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
                {/* Left: Title */}
                <div className="min-w-0">
                  <div className="truncate text-xl font-semibold font-display sm:text-2xl xl:text-xl">
                    {activeLabel}
                  </div>
                  {/* Show subtitle from sm+, keep it on lg as well */}
                  <div className="rx-muted mt-0.5 hidden text-sm sm:block">
                    Curated options across the Balkan peninsula
                  </div>
                </div>

                {/* Middle: Search + results
                    - Mobile: full width row
                    - Large: inline, fixed-ish width
                */}
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center xl:w-auto xl:flex-1 xl:justify-center">
                  <div className="flex w-full items-center gap-2 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 sm:py-2 xl:w-full xl:max-w-[360px] 2xl:max-w-[420px]">
                    <Search size={16} className="rx-muted" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      className="w-full bg-transparent text-sm outline-none placeholder:text-[color:var(--muted)]"
                      placeholder={`Search ${activeLabel.toLowerCase()}...`}
                    />
                    {query.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        className="grid h-7 w-7 place-items-center rounded-full hover:bg-[color:var(--surface)]"
                        aria-label="Clear search"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>

                  {/* Results count (stable width + truncation on lg) */}
                  <div className="hidden text-xs xl:block xl:w-[220px] xl:flex-none 2xl:w-[260px]">
                    <span className="rx-muted inline-flex items-center gap-1">
                      <span className="font-semibold text-[color:var(--text)]">{filteredItems.length}</span>

                      {q ? (
                        <>
                          <span>of</span>
                          <span className="font-semibold text-[color:var(--text)]">{baseItems.length}</span>
                          <span>for</span>

                          {/* ✅ truncates long queries and prevents layout breaking */}
                          <span className="min-w-0 max-w-[150px] truncate font-semibold text-[color:var(--gold2)]">
                            “{query.trim()}”
                          </span>
                        </>
                      ) : (
                        <span>results</span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex w-full items-center gap-2 sm:w-auto xl:justify-end">
                  <button
                    className="rx-btn rx-btn-ghost px-3 py-2.5 sm:px-4"
                    onClick={toggleTheme}
                    type="button"
                    aria-label="Toggle theme"
                  >
                    {mounted && theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  </button>

                  {!effectiveAuthed ? (
                    <>
                      <Link className="rx-btn rx-btn-ghost px-3 py-2.5 sm:px-4" href="/auth/login">
                        Login
                      </Link>
                      <Link className="rx-btn rx-btn-primary px-3 py-2.5 sm:px-4" href="/auth/register">
                        Register <ArrowRight size={16} />
                      </Link>
                    </>
                  ) : (
                    <div className="relative" ref={userMenuRef}>
                      <button
                        className="rx-btn rx-btn-ghost max-w-[180px] px-3 py-2 sm:max-w-[220px] sm:px-4 xl:max-w-[240px]"
                        onClick={() => setUserMenuOpen((v) => !v)}
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={userMenuOpen}
                      >
                        <span className="truncate py-0.5">{userEmail}</span>
                        <ChevronDown
                          size={16}
                          className={`transition-transform duration-200 ${userMenuOpen ? "rotate-180" : ""}`}
                        />
                      </button>

                      {userMenuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/92 p-1 shadow-[var(--shadow)] backdrop-blur-xl"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setUserMenuOpen(false);
                              router.push("/profile/me");
                            }}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55"
                          >
                            <User size={15} />
                            <span>My profile</span>
                          </button>

                          {showClientDashboard && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setUserMenuOpen(false);
                                router.push("/client-dashboard/my-services");
                              }}
                              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55"
                            >
                              <LayoutDashboard size={15} />
                              <span>Client dashboard</span>
                            </button>
                          )}

                          <button
                            type="button"
                            role="menuitem"
                            onClick={logout}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55"
                          >
                            <LogOut size={15} />
                            <span>Logout</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="flex min-h-0 flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6">
            {servicesLoading ? (
              <div className="rx-card p-6 sm:p-8">
                <div className="text-lg font-semibold font-display">Loading services</div>
                <div className="rx-muted mt-2 text-sm">
                  Fetching available listings...
                </div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rx-card p-6 sm:p-8">
                <div className="text-lg font-semibold font-display">No matches</div>
                <div className="rx-muted mt-2 text-sm">
                  Try searching by city, title, or property type.
                </div>
              </div>
            ) : (
              <div ref={listViewportRef} className="min-h-0 flex-1 overflow-hidden">
                <motion.div
                  className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                key={`${active}-${safePage}`}
              >
                {visibleItems.map((it) => (
                  <button
                    data-page-card
                    key={it.id}
                    onClick={() => onSelectItem(it)}
                    className="rx-card group overflow-hidden text-left"
                    type="button"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden xl:aspect-[2/1]">
                      <Image
                        src={it.image}
                        alt={it.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        onError={() => refreshImageUrls()}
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

                      <div className="absolute bottom-3 left-3 right-3">
                        <div className="text-sm font-semibold text-white sm:text-base">
                          {it.title}
                        </div>
                        <div className="text-xs text-white/80">
                          {it.location} • {it.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="rx-pill">Balkan Picks</span>

                        {effectiveAuthed ? (
                          <div className="text-right text-xs sm:text-sm">
                            <div className="rx-muted">{it.priceEur}</div>
                            <div className="font-semibold text-[color:var(--gold)]">
                              {it.priceBtc}
                            </div>
                          </div>
                        ) : (
                          <div className="text-right text-xs sm:text-sm">
                            <div className="rx-muted">€ —</div>
                            <div className="rx-muted">BTC —</div>
                          </div>
                        )}
                      </div>

                      <div className="rx-muted mt-2 text-xs">
                        Click to {effectiveAuthed ? "open details" : "login and unlock"}
                      </div>
                    </div>
                  </button>
                ))}
                </motion.div>
              </div>
            )}
            {filteredItems.length > 0 && totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Link
                  href={pageHref(safePage - 1)}
                  className={`rx-btn rx-btn-ghost px-3 py-2 text-sm ${safePage <= 1 ? "pointer-events-none opacity-50" : ""}`}
                  aria-disabled={safePage <= 1}
                >
                  Prev
                </Link>
                {pageLinks.map((page) => (
                  <Link
                    key={`dashboard-page-${page}`}
                    href={pageHref(page)}
                    className={`rx-btn px-3 py-2 text-sm ${page === safePage ? "rx-btn-primary" : "rx-btn-ghost"}`}
                  >
                    {page}
                  </Link>
                ))}
                <Link
                  href={pageHref(safePage + 1)}
                  className={`rx-btn rx-btn-ghost px-3 py-2 text-sm ${
                    safePage >= totalPages ? "pointer-events-none opacity-50" : ""
                  }`}
                  aria-disabled={safePage >= totalPages}
                >
                  Next
                </Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
