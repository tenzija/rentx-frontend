import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MapPin, Shield, Sparkles, Wallet } from "lucide-react";
import { ethers } from "ethers";

import { isAuthedServer } from "@/lib/auth-server";
import { CATALOG, TabKey } from "@/lib/catalog";
import ReserveWidget from "@/components/booking/ReserveWidget";
import ServiceImageCarousel from "@/components/dashboard/ServiceImageCarousel";
import ItemLocationMap from "@/components/dashboard/ItemLocationMap";

type ServicePricing = {
  paymentToken: string;
  amountPerUnit: string;
  tokenSymbol?: string;
  tokenDecimals?: number | string;
  amountPerUnitEur?: number | string | null;
};

type ServiceDetail = {
  _id: string;
  serviceType: number;
  title: string;
  description: string;
  providerAddress: string;
  pricing: ServicePricing[];
  images?: unknown[];
  lat?: number | string;
  lng?: number | string;
  latitude?: number | string;
  longitude?: number | string;
  location?: {
    lat?: number | string;
    lng?: number | string;
    latitude?: number | string;
    longitude?: number | string;
    address?: string;
    label?: string;
    city?: string;
    country?: string;
    coordinates?: unknown;
  } | null;
};

type ItemPageSearchParams = {
  priceEur?: string | string[];
  priceCrypto?: string | string[];
};

type ResolvedMapLocation = {
  latitude: number;
  longitude: number;
  streetLabel: string;
  areaLabel: string;
  isPlaceholder: boolean;
};

const NOVI_SAD_PLACEHOLDER_STREETS = [
  {
    streetLabel: "Zmaj Jovina Street",
    areaLabel: "Stari Grad, Novi Sad, Serbia",
    latitude: 45.25659,
    longitude: 19.84564,
  },
  {
    streetLabel: "Dunavska Street",
    areaLabel: "Danube Park Quarter, Novi Sad, Serbia",
    latitude: 45.25772,
    longitude: 19.85053,
  },
  {
    streetLabel: "Bulevar Oslobodjenja",
    areaLabel: "City Center Axis, Novi Sad, Serbia",
    latitude: 45.25233,
    longitude: 19.83682,
  },
  {
    streetLabel: "Jevrejska Street",
    areaLabel: "Urban Core, Novi Sad, Serbia",
    latitude: 45.25294,
    longitude: 19.84013,
  },
  {
    streetLabel: "Bulevar Mihajla Pupina",
    areaLabel: "Boulevard District, Novi Sad, Serbia",
    latitude: 45.25537,
    longitude: 19.84779,
  },
] as const;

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

function normalizeTokenAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^0x0+$/i.test(raw)) return ethers.ZeroAddress;
  if (ethers.isAddress(raw)) return ethers.getAddress(raw);
  return raw;
}

function formatAmountPerUnit(rawAmount?: string, decimals = 18) {
  const raw = String(rawAmount ?? "").trim();
  if (!/^\d+$/.test(raw)) return raw || "â€”";
  try {
    return ethers.formatUnits(BigInt(raw), decimals);
  } catch {
    return raw || "â€”";
  }
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function isValidLatitude(value: number | null): value is number {
  return value != null && value >= -90 && value <= 90;
}

function isValidLongitude(value: number | null): value is number {
  return value != null && value >= -180 && value <= 180;
}

function hashStringToIndex(seed: string, modulo: number) {
  if (modulo <= 0) return 0;
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return hash % modulo;
}

function extractCoordinates(value: unknown): { latitude: number; longitude: number } | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;

  const latitude = toFiniteNumber(record.latitude ?? record.lat);
  const longitude = toFiniteNumber(record.longitude ?? record.lng);
  if (isValidLatitude(latitude) && isValidLongitude(longitude)) {
    return { latitude, longitude };
  }

  const coordinates = record.coordinates;
  if (Array.isArray(coordinates) && coordinates.length >= 2) {
    const longitudeFromArray = toFiniteNumber(coordinates[0]);
    const latitudeFromArray = toFiniteNumber(coordinates[1]);
    if (isValidLatitude(latitudeFromArray) && isValidLongitude(longitudeFromArray)) {
      return { latitude: latitudeFromArray, longitude: longitudeFromArray };
    }
  }

  if (coordinates && typeof coordinates === "object") {
    const nested = extractCoordinates(coordinates);
    if (nested) return nested;
  }

  return null;
}

function firstNonEmptyString(...values: unknown[]) {
  for (const value of values) {
    const next = String(value ?? "").trim();
    if (next) return next;
  }
  return "";
}

function resolveMapLocation(id: string, service: ServiceDetail | null): ResolvedMapLocation {
  const fromService = extractCoordinates(service) ?? extractCoordinates(service?.location ?? null);
  if (fromService) {
    const locationRecord =
      service?.location && typeof service.location === "object"
        ? (service.location as Record<string, unknown>)
        : null;
    const streetLabel = firstNonEmptyString(locationRecord?.label, locationRecord?.address, "Service location");
    const city = firstNonEmptyString(locationRecord?.city);
    const country = firstNonEmptyString(locationRecord?.country);
    const areaLabel = [city, country].filter((part) => part.length > 0).join(", ") || "Provider area";

    return {
      ...fromService,
      streetLabel,
      areaLabel,
      isPlaceholder: false,
    };
  }

  const fallbackIndex = hashStringToIndex(id, NOVI_SAD_PLACEHOLDER_STREETS.length);
  const fallback = NOVI_SAD_PLACEHOLDER_STREETS[fallbackIndex];
  return {
    latitude: fallback.latitude,
    longitude: fallback.longitude,
    streetLabel: fallback.streetLabel,
    areaLabel: fallback.areaLabel,
    isPlaceholder: true,
  };
}

function formatEur(value: number) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function firstSearchParam(value?: string | string[]) {
  if (Array.isArray(value)) return value[0] ?? "";
  return String(value ?? "");
}

async function fetchService(id: string): Promise<ServiceDetail | null> {
  const base = process.env.BACKEND_API_URL ?? "http://localhost:4000";
  const r = await fetch(`${base}/api/services/${id}`, { cache: "no-store" });
  if (!r.ok) return null;
  return (await r.json().catch(() => null)) as ServiceDetail | null;
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<ItemPageSearchParams>;
}) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(`/dashboard/item/${id}`)}`);
  }

  const svc = isMongoId(id) ? await fetchService(id) : null;

  const demo = svc ? null : findItem(id);
  if (!svc && !demo) redirect("/dashboard");

  const routePriceEur = firstSearchParam(resolvedSearchParams?.priceEur).trim();
  const routePriceCrypto = firstSearchParam(resolvedSearchParams?.priceCrypto).trim();

  const firstPricing = Array.isArray(svc?.pricing) && svc.pricing.length > 0 ? svc.pricing[0] : null;
  const token = normalizeTokenAddress(firstPricing?.paymentToken);
  const tokenSymbolRaw = String(firstPricing?.tokenSymbol ?? "").trim();
  const tokenSymbol =
    tokenSymbolRaw ||
    (token === ethers.ZeroAddress ? "ETH" : ethers.isAddress(token) ? shortAddr(token) : "â€”");
  const tokenDecimalsRaw = Number(firstPricing?.tokenDecimals);
  const tokenDecimals = Number.isFinite(tokenDecimalsRaw) && tokenDecimalsRaw >= 0 ? tokenDecimalsRaw : 18;
  const tokenAmount = formatAmountPerUnit(firstPricing?.amountPerUnit, tokenDecimals);

  const eurFromPricing = toFiniteNumber(firstPricing?.amountPerUnitEur);
  const fallbackPriceEur =
    eurFromPricing != null && eurFromPricing >= 0
      ? `${formatEur(eurFromPricing)} EUR`
      : demo?.priceEur ?? "â€”";
  const fallbackPriceCrypto =
    firstPricing
      ? [tokenAmount, tokenSymbol].filter((part) => part && part !== "â€”").join(" ") || "â€”"
      : demo?.priceBtc ?? "â€”";

  const displayPriceEur = routePriceEur || fallbackPriceEur;
  const displayPriceCrypto = routePriceCrypto || fallbackPriceCrypto;
  const providerLabel = svc ? shortAddr(String(svc.providerAddress ?? "")) : "N/A";

  const title = svc ? String(svc.title) : demo!.title;
  const location = svc ? `Provider ${providerLabel}` : demo!.location;
  const subtitle = svc ? String(svc.description ?? "").slice(0, 40) + "..." : demo!.subtitle;

  const images = Array.isArray(svc?.images) && svc.images.length > 0
    ? svc.images.map((value: unknown) => String(value ?? "")).filter((value: string) => value.trim().length > 0)
    : [demo ? demo.image : "/images/beograd.jpg"];
  const mapLocation = resolveMapLocation(id, svc);

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 15% 10%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(200,155,44,0.12), transparent 60%)",
        }}
      />

      <div className="rx-container py-8 sm:py-10">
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
                      {location} - {subtitle}
                    </p>
                  </div>
                </div>

                <div className="rx-card border-white/10 bg-black/25 backdrop-blur-xl p-4 sm:p-5">
                  <div className="text-xs text-white/70">Service provider {providerLabel}</div>
                  <div className="mt-1 text-sm text-white/75">
                    {displayPriceEur}
                  </div>
                  <div className="mt-1 text-lg font-semibold text-[color:var(--gold)]">
                    {displayPriceCrypto}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8 lg:flex lg:min-h-full lg:flex-col">
                <div className="text-lg font-semibold font-display">Overview</div>
                <p className="rx-muted mt-2 text-sm leading-relaxed">
                  {svc
                    ? String(svc.description ?? "")
                    : "Premium listing experience with crypto-first checkout. This is a demo details view - connect real availability, policies, and booking actions later."}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["Instant reservation intent", "Partner-ready flow", "Clear pricing", "Mobile-first UX"].map((t) => (
                    <span key={t} className="rx-pill">
                      <Check size={16} /> {t}
                    </span>
                  ))}
                </div>

                <div className="lg:mt-auto">
                  <div className="mt-6">
                    <ItemLocationMap
                      title={title}
                      latitude={mapLocation.latitude}
                      longitude={mapLocation.longitude}
                      streetLabel={mapLocation.streetLabel}
                      areaLabel={mapLocation.areaLabel}
                      isPlaceholder={mapLocation.isPlaceholder}
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 lg:flex lg:min-h-full lg:flex-col lg:justify-end">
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
                  <div className="text-sm font-semibold">Location status</div>
                  <div className="rx-muted mt-2 text-sm">
                    {mapLocation.isPlaceholder
                      ? `Using placeholder coordinates near ${mapLocation.streetLabel} (Novi Sad) until listing coordinates are provided by backend.`
                      : "Using listing coordinates from backend-provided location data."}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* <div className="mt-6">
          <Link className="rx-pill hover:opacity-100 opacity-90" href="/dashboard">
            <ArrowLeft size={16} /> Back to dashboard
          </Link>
        </div> */}
      </div>
    </div>
  );
}
