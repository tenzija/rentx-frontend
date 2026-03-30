"use client";
/* eslint-disable @next/next/no-img-element */

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  AnimatePresence,
  animate as motionAnimate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { ethers } from "ethers";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  Gem,
  MapPin,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatDateLabel, formatDateLabelFromUnix } from "@/lib/date-display";

type Booking = {
  _id?: string;
  bookingId?: string;
  offchainRef?: string;
  serviceType?: number;
  serviceId?: string;
  service_id?: string;
  payer?: string;
  recipient?: string;
  provider?: string;
  start?: number;
  end?: number;
  units?: number;
  paymentToken?: string;
  price?: string;
  status?: string;
  tokenId?: number | string | null;
  createdAt?: string;
  title?: string;
  description?: string;
  serviceDescription?: string;
  service_description?: string;
  service?: {
    _id?: string;
    title?: string;
    description?: string;
  } | null;
  serviceSnapshot?: {
    _id?: string;
    title?: string;
    description?: string;
  } | null;
  item?: {
    serviceId?: string;
    service_id?: string;
    title?: string;
    description?: string;
  } | null;
  quoteItem?: {
    serviceId?: string;
    service_id?: string;
  } | null;
};

type MetadataAttribute = { trait_type?: string; value?: unknown };
type NftMetadata = {
  name?: string;
  description?: string;
  image?: string;
  animation_url?: string;
  attributes?: MetadataAttribute[];
  properties?: Record<string, unknown>;
};

type ServiceAddressRecord = {
  street?: unknown;
  houseNumber?: unknown;
  city?: unknown;
  state?: unknown;
  postalCode?: unknown;
  country?: unknown;
  formatted?: unknown;
};

type ServiceLocationInfo = {
  street: string | null;
  area: string | null;
};

const ERC20_METADATA_ABI = ["function symbol() view returns (string)", "function decimals() view returns (uint8)"] as const;

function shortAddr(value?: string | null) {
  if (!value || !value.startsWith("0x") || value.length < 10) return value ?? "N/A";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function normalizeWalletAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  return raw.length > 0 ? raw : null;
}

function normalizeTokenAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^0x0+$/i.test(raw)) return ethers.ZeroAddress;
  if (ethers.isAddress(raw)) return ethers.getAddress(raw);
  return raw;
}

function normalizeTokenId(value: unknown): string | null {
  if (typeof value === "number") {
    if (!Number.isInteger(value) || value < 0) return null;
    return String(value);
  }

  if (typeof value === "bigint") {
    if (value < 0n) return null;
    return value.toString();
  }

  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const parsed = BigInt(trimmed);
    if (parsed < 0n) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function formatEpoch(value?: number) {
  return formatDateLabelFromUnix(value);
}

function formatTimestamp(value?: string) {
  return formatDateLabel(value);
}

function formatTokenAmount(rawAmount?: string, decimals = 18) {
  const raw = String(rawAmount ?? "").trim();
  if (!/^\d+$/.test(raw)) return raw || "N/A";
  try {
    return ethers.formatUnits(BigInt(raw), decimals);
  } catch {
    return raw;
  }
}

function serviceTypeLabel(type?: number) {
  if (type === 0) return "Buy";
  if (type === 1) return "Rent (Daily)";
  if (type === 2) return "Rent (Monthly)";
  if (type === 3) return "Flights";
  if (type === 4) return "Activities";
  return "Unknown";
}

function safeTokenDecimals(value: unknown, fallback = 18) {
  const parsed =
    typeof value === "bigint" ? Number(value) : typeof value === "number" ? value : Number.NaN;
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) return fallback;
  return parsed;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function isNegativeStatus(status?: string) {
  const value = String(status ?? "").toUpperCase();
  return value === "CANCELLED" || value === "CANCELED" || value === "REFUNDED" || value === "FAILED";
}

function statusStyles(status?: string) {
  const value = String(status ?? "").toUpperCase();
  if (value === "CONFIRMED" || value === "FULFILLED") {
    return "border-emerald-500/30 bg-emerald-500/12 text-emerald-500";
  }
  if (value === "PENDING") {
    return "border-amber-500/30 bg-amber-500/12 text-amber-500";
  }
  if (isNegativeStatus(value)) {
    return "border-rose-500/30 bg-rose-500/12 text-rose-500";
  }
  return "border-[color:var(--border)] bg-[color:var(--surface)]/55 text-[color:var(--text)]";
}

function getInjectedEip1193Provider(): ethers.Eip1193Provider | null {
  const ethereum = (window as Window & { ethereum?: unknown }).ethereum;
  if (!ethereum || typeof ethereum !== "object") return null;
  if (!("request" in ethereum) || typeof (ethereum as { request?: unknown }).request !== "function") {
    return null;
  }
  return ethereum as ethers.Eip1193Provider;
}

function nativeSymbolForChain(chainId?: bigint) {
  if (chainId === 137n || chainId === 80001n || chainId === 80002n) return "POL";
  if (chainId === 56n || chainId === 97n) return "BNB";
  if (chainId === 43114n || chainId === 43113n) return "AVAX";
  return "ETH";
}

function normalizeAssetUrl(value?: string | null): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (raw.startsWith("ipfs://")) {
    const cid = raw.replace(/^ipfs:\/\//, "").replace(/^ipfs\//, "");
    return cid ? `https://ipfs.io/ipfs/${cid}` : null;
  }
  return raw;
}

function metadataImageUrl(metadata: NftMetadata | null) {
  if (!metadata) return null;
  const direct = normalizeAssetUrl(metadata.image);
  if (direct) return direct;

  const rawPropertiesImage = metadata.properties?.image;
  if (typeof rawPropertiesImage === "string") {
    return normalizeAssetUrl(rawPropertiesImage);
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function firstNonEmptyString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return null;
}

function sanitizeAddressPart(value: unknown) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : "";
}

function serviceStreetLabel(address?: ServiceAddressRecord | null) {
  const street = sanitizeAddressPart(address?.street);
  const houseNumber = sanitizeAddressPart(address?.houseNumber);
  const composed = [houseNumber, street].filter(Boolean).join(" ").trim();
  if (composed) return composed;

  const formatted = sanitizeAddressPart(address?.formatted);
  if (!formatted) return null;
  return formatted.split(",")[0]?.trim() ?? null;
}

function serviceAreaLabel(address?: ServiceAddressRecord | null) {
  const city = sanitizeAddressPart(address?.city);
  const state = sanitizeAddressPart(address?.state);
  const postalCode = sanitizeAddressPart(address?.postalCode);
  const country = sanitizeAddressPart(address?.country);
  const composed = [city, state, postalCode, country].filter(Boolean).join(", ");
  if (composed) return composed;

  const formatted = sanitizeAddressPart(address?.formatted);
  if (!formatted) return null;
  const segments = formatted
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return segments.length > 1 ? segments.slice(1).join(", ") : null;
}

function serviceLocationAreaLabel(locationRecord?: Record<string, unknown> | null) {
  if (!locationRecord) return null;
  const city = firstNonEmptyString(locationRecord.city);
  const country = firstNonEmptyString(locationRecord.country);
  const composed = [city, country].filter(Boolean).join(", ");
  return composed || null;
}

function resolveServiceLocationInfo(serviceValue: unknown): ServiceLocationInfo {
  const serviceRecord = asRecord(serviceValue);
  if (!serviceRecord) {
    return { street: null, area: null };
  }

  const addressRecord = asRecord(serviceRecord.address) as ServiceAddressRecord | null;
  const locationRecord = asRecord(serviceRecord.location);

  return {
    street: firstNonEmptyString(
      serviceStreetLabel(addressRecord),
      firstNonEmptyString(locationRecord?.label, locationRecord?.address)
    ),
    area: firstNonEmptyString(serviceAreaLabel(addressRecord), serviceLocationAreaLabel(locationRecord)),
  };
}

function normalizeTraitType(value?: string) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");
}

function parseIntegerLike(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) ? value : null;
  }

  if (typeof value === "bigint") {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  return null;
}

function traitLabel(type?: string) {
  const raw = String(type ?? "").trim();
  if (!raw) return "Attribute";

  const normalized = normalizeTraitType(raw);
  const mapped: Record<string, string> = {
    servicetype: "Service type",
    paymenttoken: "Payment token",
    bookingid: "Booking ID",
    tokenid: "Token ID",
    serviceid: "Service ID",
    offchainref: "Offchain reference",
    metadatahash: "Metadata hash",
  };

  const knownLabel = mapped[normalized];
  if (knownLabel) return knownLabel;

  return raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function extractBookingServiceSnapshot(booking: Booking | null) {
  if (!booking) {
    return {
      serviceId: null,
      title: null,
      description: null,
      street: null,
      area: null,
    };
  }

  const service = asRecord(booking.service) ?? asRecord(booking.serviceSnapshot);
  const item = asRecord(booking.item);
  const quoteItem = asRecord(booking.quoteItem);
  const serviceLocation = resolveServiceLocationInfo(service);
  const itemLocation = resolveServiceLocationInfo(item);

  return {
    serviceId: firstNonEmptyString(
      booking.serviceId,
      booking.service_id,
      service?._id,
      item?.serviceId,
      item?.service_id,
      quoteItem?.serviceId,
      quoteItem?.service_id
    ),
    title: firstNonEmptyString(booking.title, service?.title, item?.title),
    description: firstNonEmptyString(
      booking.serviceDescription,
      booking.service_description,
      booking.description,
      service?.description,
      item?.description
    ),
    street: firstNonEmptyString(serviceLocation.street, itemLocation.street),
    area: firstNonEmptyString(serviceLocation.area, itemLocation.area),
  };
}

function metadataLinkedServiceDescription(metadata: NftMetadata | null) {
  const properties = asRecord(metadata?.properties);
  const service = asRecord(properties?.service);
  const item = asRecord(properties?.item);

  return firstNonEmptyString(
    properties?.serviceDescription,
    properties?.service_description,
    service?.description,
    item?.description
  );
}

function metadataLinkedServiceLocation(metadata: NftMetadata | null): ServiceLocationInfo {
  const properties = asRecord(metadata?.properties);
  const service = asRecord(properties?.service);
  const item = asRecord(properties?.item);
  const serviceLocation = resolveServiceLocationInfo(service);
  const itemLocation = resolveServiceLocationInfo(item);

  return {
    street: firstNonEmptyString(serviceLocation.street, itemLocation.street),
    area: firstNonEmptyString(serviceLocation.area, itemLocation.area),
  };
}

export default function NftDetailShell({ tokenId }: { tokenId: string }) {
  const { user, refresh } = useAuth();
  const { theme, setTheme } = useTheme();
  const reduceMotion = useReducedMotion();

  const [mounted, setMounted] = React.useState(false);
  const [profileReady, setProfileReady] = React.useState(false);
  const [bookingsLoading, setBookingsLoading] = React.useState(false);
  const [bookingsFetched, setBookingsFetched] = React.useState(false);
  const [bookingsError, setBookingsError] = React.useState<string | null>(null);
  const [bookings, setBookings] = React.useState<Booking[]>([]);
  const [metadataLoading, setMetadataLoading] = React.useState(false);
  const [metadataError, setMetadataError] = React.useState<string | null>(null);
  const [metadata, setMetadata] = React.useState<NftMetadata | null>(null);
  const [linkedService, setLinkedService] = React.useState<{
    title: string | null;
    description: string | null;
    street: string | null;
    area: string | null;
  }>({
    title: null,
    description: null,
    street: null,
    area: null,
  });
  const [linkedServiceLoading, setLinkedServiceLoading] = React.useState(false);
  const [paymentSymbol, setPaymentSymbol] = React.useState<string>("ETH");
  const [paymentDecimals, setPaymentDecimals] = React.useState<number>(18);
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [desktopViewport, setDesktopViewport] = React.useState(false);
  const [serviceDescriptionModalOpen, setServiceDescriptionModalOpen] = React.useState(false);
  const [serviceDetailsModalOpen, setServiceDetailsModalOpen] = React.useState(false);
  const [desktopServiceDescriptionTooLong, setDesktopServiceDescriptionTooLong] = React.useState(false);
  const serviceDescriptionMeasureRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    let cancelled = false;
    async function hydrateProfile() {
      try {
        await refresh();
      } finally {
        if (!cancelled) setProfileReady(true);
      }
    }

    void hydrateProfile();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const walletAddress = normalizeWalletAddress(user?.wallet_address ?? null);

  React.useEffect(() => {
    if (!profileReady) return;

    if (!walletAddress) {
      setBookings([]);
      setBookingsError(null);
      setBookingsFetched(true);
      setBookingsLoading(false);
      return;
    }

    let cancelled = false;
    async function loadBookings() {
      setBookingsLoading(true);
      setBookingsFetched(false);
      setBookingsError(null);
      try {
        const res = await fetch(`/api/quotes/bookings/bought/${walletAddress}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { error?: string; bookings?: Booking[] };
        if (!res.ok) {
          throw new Error(String(data?.error ?? "Failed to load your bookings"));
        }
        if (!cancelled) {
          setBookings(Array.isArray(data?.bookings) ? data.bookings : []);
        }
      } catch (error: unknown) {
        if (!cancelled) setBookingsError(getErrorMessage(error, "Failed to load your bookings"));
      } finally {
        if (!cancelled) {
          setBookingsLoading(false);
          setBookingsFetched(true);
        }
      }
    }

    void loadBookings();
    return () => {
      cancelled = true;
    };
  }, [profileReady, walletAddress]);

  const ownedBooking = React.useMemo(() => {
    return bookings.find((booking) => normalizeTokenId(booking.tokenId) === tokenId) ?? null;
  }, [bookings, tokenId]);

  const bookingServiceSnapshot = React.useMemo(() => extractBookingServiceSnapshot(ownedBooking), [ownedBooking]);

  React.useEffect(() => {
    if (!ownedBooking) {
      setMetadata(null);
      setMetadataError(null);
      setMetadataLoading(false);
      return;
    }

    let cancelled = false;
    async function loadMetadata() {
      setMetadataLoading(true);
      setMetadataError(null);
      try {
        const res = await fetch(`/api/metadata/${encodeURIComponent(tokenId)}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as NftMetadata;
        if (!res.ok) {
          throw new Error(`Metadata unavailable for token #${tokenId}`);
        }
        if (!cancelled) setMetadata(data);
      } catch (error: unknown) {
        if (!cancelled) setMetadataError(getErrorMessage(error, "Failed to load NFT metadata"));
      } finally {
        if (!cancelled) setMetadataLoading(false);
      }
    }

    void loadMetadata();
    return () => {
      cancelled = true;
    };
  }, [ownedBooking, tokenId]);

  React.useEffect(() => {
    const serviceId = bookingServiceSnapshot.serviceId;
    if (!serviceId) {
      setLinkedService({ title: null, description: null, street: null, area: null });
      setLinkedServiceLoading(false);
      return;
    }

    let cancelled = false;
    async function loadLinkedService(currentServiceId: string) {
      setLinkedServiceLoading(true);
      try {
        const res = await fetch(`/api/services/${encodeURIComponent(currentServiceId)}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { service?: unknown } & Record<string, unknown>;
        if (!res.ok) throw new Error("Failed to load linked service");

        const servicePayload = asRecord(data.service) ?? asRecord(data);
        const serviceLocation = resolveServiceLocationInfo(servicePayload);
        if (!cancelled) {
          setLinkedService({
            title: firstNonEmptyString(servicePayload?.title),
            description: firstNonEmptyString(servicePayload?.description),
            street: serviceLocation.street,
            area: serviceLocation.area,
          });
        }
      } catch {
        if (!cancelled) {
          setLinkedService({ title: null, description: null, street: null, area: null });
        }
      } finally {
        if (!cancelled) setLinkedServiceLoading(false);
      }
    }

    void loadLinkedService(serviceId);
    return () => {
      cancelled = true;
    };
  }, [bookingServiceSnapshot.serviceId]);

  React.useEffect(() => {
    if (!ownedBooking) {
      setPaymentSymbol("ETH");
      setPaymentDecimals(18);
      return;
    }
    const booking = ownedBooking;

    let cancelled = false;
    async function loadPaymentSymbol() {
      const normalizedPaymentToken = normalizeTokenAddress(booking.paymentToken);
      if (!normalizedPaymentToken) {
        if (!cancelled) {
          setPaymentSymbol("N/A");
          setPaymentDecimals(18);
        }
        return;
      }

      const ethereum = getInjectedEip1193Provider();
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "";
      const provider =
        ethereum
          ? new ethers.BrowserProvider(ethereum)
          : rpcUrl
          ? new ethers.JsonRpcProvider(rpcUrl)
          : null;

      let nativeSymbol = "ETH";
      if (provider) {
        try {
          const network = await provider.getNetwork();
          nativeSymbol = nativeSymbolForChain(network.chainId);
        } catch {}
      }

      if (normalizedPaymentToken === ethers.ZeroAddress) {
        if (!cancelled) {
          setPaymentSymbol(nativeSymbol);
          setPaymentDecimals(18);
        }
        return;
      }

      if (!ethers.isAddress(normalizedPaymentToken)) {
        if (!cancelled) {
          setPaymentSymbol(shortAddr(normalizedPaymentToken));
          setPaymentDecimals(18);
        }
        return;
      }

      if (!provider) {
        if (!cancelled) {
          setPaymentSymbol(shortAddr(normalizedPaymentToken));
          setPaymentDecimals(18);
        }
        return;
      }

      try {
        const contract = new ethers.Contract(normalizedPaymentToken, ERC20_METADATA_ABI, provider);
        const [symbolRaw, decimalsRaw] = await Promise.all([
          contract.symbol().catch(() => null),
          contract.decimals().catch(() => null),
        ]);
        const symbol = String(symbolRaw ?? "").trim();
        const decimals = safeTokenDecimals(decimalsRaw, 18);
        if (!cancelled) {
          setPaymentSymbol(symbol || shortAddr(normalizedPaymentToken));
          setPaymentDecimals(decimals);
        }
      } catch {
        if (!cancelled) {
          setPaymentSymbol(shortAddr(normalizedPaymentToken));
          setPaymentDecimals(18);
        }
      }
    }

    void loadPaymentSymbol();
    return () => {
      cancelled = true;
    };
  }, [ownedBooking]);

  const traits = React.useMemo(() => {
    if (!metadata?.attributes) return [];
    return metadata.attributes.filter((attr) => attr.trait_type || attr.value != null);
  }, [metadata?.attributes]);
  const metadataServiceType = React.useMemo(() => {
    const trait = traits.find((attr) => normalizeTraitType(attr.trait_type) === "servicetype");
    return parseIntegerLike(trait?.value);
  }, [traits]);
  const bookingServiceType = parseIntegerLike(ownedBooking?.serviceType);
  const resolvedServiceType = bookingServiceType ?? metadataServiceType;
  const hideStartEndTraits = resolvedServiceType === 0;
  const visibleTraits = React.useMemo(() => {
    return traits.filter((attr) => {
      const normalized = normalizeTraitType(attr.trait_type);
      if (hideStartEndTraits && (normalized === "start" || normalized === "end")) return false;
      return true;
    });
  }, [hideStartEndTraits, traits]);

  const activeDays = React.useMemo(() => {
    if (!ownedBooking?.start || !ownedBooking?.end) return null;
    const delta = Math.floor((ownedBooking.end - ownedBooking.start) / 86400);
    return delta > 0 ? delta : null;
  }, [ownedBooking?.end, ownedBooking?.start]);
  const linkedServiceTitle = firstNonEmptyString(linkedService.title, bookingServiceSnapshot.title);
  const linkedServiceDescription = firstNonEmptyString(
    linkedService.description,
    bookingServiceSnapshot.description,
    metadataLinkedServiceDescription(metadata)
  );
  const linkedServiceDescriptionText =
    linkedServiceDescription ??
    (linkedServiceLoading
      ? "Loading linked service description..."
      : "No linked service description is available for this booking.");
  const metadataServiceLocation = metadataLinkedServiceLocation(metadata);
  const linkedServiceStreet = firstNonEmptyString(
    linkedService.street,
    bookingServiceSnapshot.street,
    metadataServiceLocation.street
  );
  const linkedServiceArea = firstNonEmptyString(
    linkedService.area,
    bookingServiceSnapshot.area,
    metadataServiceLocation.area
  );
  const hasLinkedServiceLocation = Boolean(linkedServiceStreet || linkedServiceArea);
  const linkedServiceLocationText = linkedServiceLoading
    ? "Loading linked service location..."
    : "No linked service location is available for this booking.";
  const linkedServiceLocationSummary = hasLinkedServiceLocation
    ? [linkedServiceStreet, linkedServiceArea].filter(Boolean).join(", ")
    : linkedServiceLocationText;
  const shouldShowServiceLocationInfo = hasLinkedServiceLocation || linkedServiceLoading;
  const bookingWindowText = `${formatEpoch(ownedBooking?.start)} - ${formatEpoch(ownedBooking?.end)}`;
  const recordCreatedText = formatTimestamp(ownedBooking?.createdAt);

  const imageUrl = metadataImageUrl(metadata);
  const amountLabel = formatTokenAmount(ownedBooking?.price, paymentDecimals);
  const isDark =
    mounted &&
    (theme === "dark" ||
      (theme === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches));
  const fallbackNftImageSrc = isDark
    ? "/images/realchainx-nft-universal.svg"
    : "/images/realchainx-nft-universal-light.svg";
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const floatY = useMotionValue(0);
  const pulseScale = useMotionValue(1);
  const smoothTiltX = useSpring(tiltX, { stiffness: 170, damping: 24, mass: 0.45 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 170, damping: 24, mass: 0.45 });
  const smoothFloatY = useSpring(floatY, { stiffness: 130, damping: 22, mass: 0.55 });
  const smoothPulseScale = useSpring(pulseScale, { stiffness: 120, damping: 20, mass: 0.6 });
  const rollZ = useTransform(smoothTiltY, [-10, 10], [-1.1, 1.1]);
  const cardTransform = useMotionTemplate`perspective(1200px) translateY(${smoothFloatY}px) rotateX(${smoothTiltX}deg) rotateY(${smoothTiltY}deg) rotateZ(${rollZ}deg) scale(${smoothPulseScale})`;
  const glowX = useTransform(smoothTiltY, [-7, 7], ["28%", "72%"]);
  const glowY = useTransform(smoothTiltX, [-7, 7], ["22%", "72%"]);
  const interactiveGlow = useMotionTemplate`radial-gradient(520px circle at ${glowX} ${glowY}, color-mix(in srgb, var(--gold) 34%, transparent), transparent 66%)`;

  async function copyValue(value: string, field: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1200);
    } catch {
      setCopiedField(null);
    }
  }

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark");
  }

  function updateHeroTilt(event: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width;
    const relY = (event.clientY - rect.top) / rect.height;
    tiltY.set((relX - 0.5) * 10);
    tiltX.set((0.5 - relY) * 10);
  }

  function clearHeroTilt() {
    tiltX.set(0);
    tiltY.set(0);
    floatY.set(0);
    pulseScale.set(1);
  }

  React.useEffect(() => {
    if (reduceMotion) {
      tiltX.set(0);
      tiltY.set(0);
      floatY.set(0);
      pulseScale.set(1);
      return;
    }

    if (desktopViewport) {
      floatY.set(0);
      pulseScale.set(1);
      return;
    }

    const tiltXControls = motionAnimate(tiltX, [0, 4.4, -3.4, 2.8, 0], {
      duration: 6.8,
      ease: "easeInOut",
      repeat: Infinity,
    });
    const tiltYControls = motionAnimate(tiltY, [-4.6, 3.8, -2.4, 3.2, -4.6], {
      duration: 7.4,
      ease: "easeInOut",
      repeat: Infinity,
    });
    const floatControls = motionAnimate(floatY, [0, -10, 0, -5, 0], {
      duration: 5.6,
      ease: "easeInOut",
      repeat: Infinity,
    });
    const scaleControls = motionAnimate(pulseScale, [1, 1.03, 0.992, 1.018, 1], {
      duration: 6.1,
      ease: "easeInOut",
      repeat: Infinity,
    });

    return () => {
      tiltXControls.stop();
      tiltYControls.stop();
      floatControls.stop();
      scaleControls.stop();
      tiltX.set(0);
      tiltY.set(0);
      floatY.set(0);
      pulseScale.set(1);
    };
  }, [desktopViewport, floatY, pulseScale, reduceMotion, tiltX, tiltY]);

  function openServiceDescriptionModal() {
    if (!desktopViewport) return;
    setServiceDetailsModalOpen(false);
    setServiceDescriptionModalOpen(true);
  }

  function closeServiceDescriptionModal() {
    setServiceDescriptionModalOpen(false);
  }

  function openServiceDetailsModal() {
    if (!desktopViewport) return;
    setServiceDescriptionModalOpen(false);
    setServiceDetailsModalOpen(true);
  }

  function closeServiceDetailsModal() {
    setServiceDetailsModalOpen(false);
  }

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(min-width: 640px)");
    setDesktopViewport(mediaQuery.matches);

    const onChange = (event: MediaQueryListEvent) => {
      setDesktopViewport(event.matches);
    };

    mediaQuery.addEventListener("change", onChange);
    return () => {
      mediaQuery.removeEventListener("change", onChange);
    };
  }, []);

  React.useEffect(() => {
    if (desktopViewport) return;
    if (serviceDescriptionModalOpen) setServiceDescriptionModalOpen(false);
    if (serviceDetailsModalOpen) setServiceDetailsModalOpen(false);
  }, [desktopViewport, serviceDescriptionModalOpen, serviceDetailsModalOpen]);

  React.useEffect(() => {
    if (!serviceDescriptionModalOpen && !serviceDetailsModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setServiceDescriptionModalOpen(false);
        setServiceDetailsModalOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [serviceDescriptionModalOpen, serviceDetailsModalOpen]);

  React.useEffect(() => {
    if (!desktopViewport) {
      setDesktopServiceDescriptionTooLong(false);
      return;
    }

    const measureOverflow = () => {
      const element = serviceDescriptionMeasureRef.current;
      if (!element) return;
      setDesktopServiceDescriptionTooLong(element.scrollHeight - element.clientHeight > 1);
    };

    const frame = window.requestAnimationFrame(measureOverflow);
    window.addEventListener("resize", measureOverflow);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", measureOverflow);
    };
  }, [desktopViewport, linkedServiceTitle, linkedServiceDescriptionText]);

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div
        className="pointer-events-none fixed inset-0 -z-20"
        style={{
          background:
            "radial-gradient(980px circle at 10% 8%, color-mix(in srgb, var(--gold) 36%, transparent), transparent 58%), radial-gradient(1080px circle at 86% 12%, color-mix(in srgb, var(--gold2) 34%, transparent), transparent 58%), linear-gradient(180deg, color-mix(in srgb, var(--surface) 46%, transparent), transparent 55%)",
        }}
      />
      <div
        className="pointer-events-none fixed inset-0 -z-20 opacity-55"
        style={{
          backgroundImage:
            "linear-gradient(120deg, color-mix(in srgb, var(--gold) 10%, transparent) 0 1px, transparent 1px), linear-gradient(58deg, color-mix(in srgb, var(--gold2) 9%, transparent) 0 1px, transparent 1px)",
          backgroundSize: "46px 46px, 54px 54px",
          maskImage: "linear-gradient(to bottom, transparent, black 14%, black 84%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 14%, black 84%, transparent)",
        }}
      />

      {!reduceMotion && (
        <>
          <motion.div
            className="pointer-events-none fixed -left-24 top-[18%] -z-10 h-64 w-64 rounded-full blur-3xl"
            style={{
              background: "color-mix(in srgb, var(--gold) 22%, transparent)",
            }}
            animate={{ y: [-14, 18, -14], x: [0, 14, 0], opacity: [0.28, 0.42, 0.28] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="pointer-events-none fixed -right-20 bottom-[18%] -z-10 h-72 w-72 rounded-full blur-3xl"
            style={{
              background: "color-mix(in srgb, var(--gold2) 24%, transparent)",
            }}
            animate={{ y: [16, -20, 16], x: [0, -16, 0], opacity: [0.24, 0.4, 0.24] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              background:
                "linear-gradient(115deg, transparent 24%, color-mix(in srgb, var(--gold) 24%, transparent) 48%, transparent 70%)",
              filter: "blur(58px)",
            }}
            animate={{ x: ["-35%", "35%", "-35%"], opacity: [0.14, 0.26, 0.14] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          />
        </>
      )}

      <div className="rx-container py-8 sm:py-10">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/profile/nfts" className="rx-btn rx-btn-ghost px-4 py-2 text-sm">
              <ArrowLeft size={16} />
              Collection
            </Link>
            <span className="rx-pill px-4 py-2 text-sm">
              <Gem size={16} />
              NFT #{tokenId}
            </span>
            {/* <motion.span
              className="rx-pill"
              animate={reduceMotion ? undefined : { y: [0, -2, 0], opacity: [0.82, 1, 0.82] }}
              transition={reduceMotion ? undefined : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <Stars size={14} />
              Immersive View
            </motion.span> */}
          </div>

          <button
            type="button"
            aria-label="Toggle theme"
            className="rx-btn rx-btn-ghost px-3 py-2"
            onClick={toggleTheme}
          >
            {mounted && isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </header>

        {!profileReady && (
          <div className="rx-card p-6">
            <div className="text-lg font-semibold font-display">Loading your profile...</div>
            <div className="rx-muted mt-2 text-sm">Preparing wallet context for token #{tokenId}.</div>
          </div>
        )}

        {profileReady && !walletAddress && (
          <div className="rx-card p-6">
            <div className="text-lg font-semibold font-display">Wallet required</div>
            <div className="rx-muted mt-2 text-sm">
              Link your wallet address in profile settings to open private NFT pages.
            </div>
            <div className="mt-4">
              <Link href="/profile/me" className="rx-btn rx-btn-primary px-4 py-2 text-sm">
                <Wallet size={15} />
                Open profile settings
              </Link>
            </div>
          </div>
        )}

        {profileReady && walletAddress && bookingsLoading && (
          <div className="rx-card p-6">
            <div className="text-lg font-semibold font-display">Loading your NFT vault...</div>
            <div className="rx-muted mt-2 text-sm">Checking token ownership and booking history.</div>
          </div>
        )}

        {profileReady && walletAddress && !bookingsLoading && bookingsError && (
          <div className="rx-card p-6">
            <div className="text-lg font-semibold font-display">Could not load NFT data</div>
            <div className="mt-2 text-sm text-rose-500">{bookingsError}</div>
          </div>
        )}

        {profileReady && walletAddress && bookingsFetched && !bookingsLoading && !bookingsError && !ownedBooking && (
          <div className="rx-card p-6">
            <div className="flex items-center gap-2 text-lg font-semibold font-display">
              <Shield size={18} />
              Access restricted
            </div>
            <div className="rx-muted mt-2 text-sm">
              Token #{tokenId} is not linked to your wallet bookings. Switch to the wallet owner or open a token from your
              collection list.
            </div>
            <div className="mt-4">
              <Link href="/profile/nfts" className="rx-btn rx-btn-ghost px-4 py-2 text-sm">
                Back to my NFTs
              </Link>
            </div>
          </div>
        )}

        {profileReady && walletAddress && ownedBooking && (
          <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-12">
            <motion.section
              className="h-full xl:col-span-7"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <div className="rx-card relative flex h-full flex-col overflow-hidden p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(700px circle at 12% 10%, color-mix(in srgb, var(--gold) 28%, transparent), transparent 62%), radial-gradient(820px circle at 88% 88%, color-mix(in srgb, var(--gold2) 24%, transparent), transparent 60%)",
                  }}
                />
                {!reduceMotion && (
                  <>
                    <motion.div
                      className="pointer-events-none absolute -inset-x-20 top-[-38%] h-[56%] blur-3xl"
                      style={{
                        background:
                          "linear-gradient(130deg, transparent 14%, color-mix(in srgb, var(--gold) 54%, transparent) 52%, transparent 90%)",
                      }}
                      animate={{ x: [0, 30, 0], y: [0, 16, 0], opacity: [0.16, 0.38, 0.16] }}
                      transition={{ duration: 9.2, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div
                      className="pointer-events-none absolute -inset-x-20 bottom-[-44%] h-[56%] blur-3xl"
                      style={{
                        background:
                          "linear-gradient(58deg, transparent 12%, color-mix(in srgb, var(--gold2) 52%, transparent) 54%, transparent 92%)",
                      }}
                      animate={{ x: [0, -24, 0], y: [0, -18, 0], opacity: [0.16, 0.36, 0.16] }}
                      transition={{ duration: 10.4, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </>
                )}

                <div className="relative overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/50 p-4 sm:p-5">
                  <div className="absolute right-3 top-3 z-10">
                    <span className={`rx-pill ${statusStyles(ownedBooking.status)}`}>
                      {isNegativeStatus(ownedBooking.status) ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                      {ownedBooking.status ?? "UNKNOWN"}
                    </span>
                  </div>

                  <motion.div
                    className="group relative mx-auto max-w-[530px]"
                    onPointerMove={desktopViewport ? updateHeroTilt : undefined}
                    onPointerLeave={desktopViewport ? clearHeroTilt : undefined}
                  >
                    {!reduceMotion && (
                      <>
                        <motion.div
                          className="pointer-events-none absolute -inset-10 rounded-[2rem] blur-3xl"
                          style={{
                            background:
                              "radial-gradient(38% 58% at 14% 16%, color-mix(in srgb, var(--gold) 44%, transparent), transparent 74%), radial-gradient(44% 62% at 86% 84%, color-mix(in srgb, var(--gold2) 40%, transparent), transparent 76%)",
                          }}
                          animate={{
                            x: [-18, 22, -18],
                            y: [10, -14, 10],
                            scale: [0.94, 1.12, 0.94],
                            rotate: [-6, 7, -6],
                            opacity: [0.24, 0.58, 0.24],
                          }}
                          transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
                        />
                        {/* <motion.div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              "radial-gradient(720px circle at 16% 20%, color-mix(in srgb, var(--gold) 30%, transparent), transparent 66%), radial-gradient(660px circle at 84% 80%, color-mix(in srgb, var(--gold2) 28%, transparent), transparent 68%)",
                          }}
                          animate={{ x: [-16, 14, -16], y: [-10, 12, -10], rotate: [-1.4, 1.6, -1.4], opacity: [0.14, 0.36, 0.14] }}
                          transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                        /> */}
                        <motion.div
                          className="pointer-events-none absolute -inset-x-24 -top-30 -bottom-40 sm:hidden"
                          style={{
                            backgroundImage:
                              "radial-gradient(color-mix(in srgb, var(--gold) 42%, transparent) 1.65px, transparent 1.65px)",
                            backgroundSize: "20px 20px",
                            maskImage:
                              "linear-gradient(to bottom, transparent, black 14%, black 100%)",
                            WebkitMaskImage:
                              "linear-gradient(to bottom, transparent, black 14%, black 100%)",
                          }}
                          animate={{ x: [-16, 14, -12], y: [0, -36, 24, 0], opacity: [0.14, 0.38, 0.2, 0.14] }}
                          transition={{ duration: 8.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <motion.div
                          className="pointer-events-none absolute -inset-x-24 -top-30 -bottom-26 hidden sm:block"
                          style={{
                            backgroundImage:
                              "radial-gradient(color-mix(in srgb, var(--gold) 42%, transparent) 1.65px, transparent 1.65px)",
                            backgroundSize: "20px 20px",
                            maskImage:
                              "linear-gradient(to bottom, transparent, black 0%, black 100%, transparent)",
                            WebkitMaskImage:
                              "linear-gradient(to bottom, transparent, black 0%, black 100%, transparent)",
                          }}
                          animate={{ x: [-10, 8, -10], y: [0, -36, 0], opacity: [0.15, 0.28, 0.15] }}
                          transition={{ duration: 9.2, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <motion.div
                          className="pointer-events-none absolute -left-[20%] -top-10 h-44 w-[150%] blur-3xl"
                          style={{
                            background:
                              "linear-gradient(100deg, transparent 8%, color-mix(in srgb, var(--gold) 38%, transparent) 48%, transparent 88%)",
                            rotate: -10,
                          }}
                          animate={{ x: [-40, 52, -40], y: [-8, 18, -8], opacity: [0.1, 0.34, 0.1] }}
                          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
                        />
                        <motion.div
                          className="pointer-events-none absolute left-0 right-0 h-20 blur-2xl"
                          style={{
                            background:
                              "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--gold2) 40%, transparent) 50%, transparent 100%)",
                          }}
                          animate={{ y: [-90, 300, -90], opacity: [0.08, 0.28, 0.08] }}
                          transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                        />
                      </>
                    )}

                    <motion.div
                      className="relative isolate flex min-h-[320px] items-center justify-center overflow-visible rounded-2xl p-4"
                      style={reduceMotion ? undefined : { transform: cardTransform }}
                      whileHover={reduceMotion ? undefined : { scale: 1.024 }}
                      transition={{ duration: 0.2 }}
                    >
                      <motion.div
                        className="pointer-events-none absolute inset-0 rounded-[1.1rem]"
                        style={{ background: interactiveGlow }}
                      />
                      {!reduceMotion && (
                        <>
                          <motion.div
                            className="pointer-events-none absolute -inset-x-10 top-[-30%] h-[56%] blur-3xl"
                            style={{
                              background:
                                "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--gold) 48%, transparent) 52%, transparent 100%)",
                            }}
                            animate={{ y: [-120, 270, -120], opacity: [0.1, 0.34, 0.1] }}
                            transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
                          />
                          <motion.div
                            className="pointer-events-none absolute -left-[20%] -top-6 h-36 w-[140%] blur-3xl"
                            style={{
                              background:
                                "linear-gradient(104deg, transparent 6%, color-mix(in srgb, var(--gold2) 34%, transparent) 48%, transparent 88%)",
                              rotate: -11,
                            }}
                            animate={{ x: [-20, 26, -20], opacity: [0.08, 0.22, 0.08] }}
                            transition={{ duration: 3.1, repeat: Infinity, ease: "easeInOut" }}
                          />
                        </>
                      )}

                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={metadata?.name ?? `RealChainX NFT #${tokenId}`}
                          className="relative z-10 max-h-[395px] w-auto rounded-xl object-contain drop-shadow-[0_12px_26px_rgba(0,0,0,0.35)]"
                          loading="eager"
                          draggable={false}
                        />
                      ) : (
                        <img
                          src={fallbackNftImageSrc}
                          alt="RealChainX NFT visual"
                          className="relative z-10 max-h-[395px] w-auto rounded-xl object-contain drop-shadow-[0_12px_26px_rgba(0,0,0,0.35)]"
                          loading="eager"
                          draggable={false}
                        />
                      )}
                    </motion.div>
                  </motion.div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {[
                      {
                        key: "certified",
                        icon: Sparkles,
                        label: "RealChainX Certified",
                      },
                      {
                        key: "duration",
                        icon: Clock3,
                        label: activeDays ? `${activeDays} day booking span` : "Duration unavailable",
                      },
                      {
                        key: "holder",
                        icon: Wallet,
                        label: `Holder: ${shortAddr(walletAddress)}`,
                      },
                    ].map((pill) => (
                      <motion.span
                        key={pill.key}
                        className="rx-pill"
                        whileHover={reduceMotion ? undefined : { y: -2, scale: 1.02 }}
                        transition={{ duration: 0.2 }}
                      >
                        <pill.icon size={14} />
                        {pill.label}
                      </motion.span>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pt-6">
                  <motion.div
                    className="relative"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08, duration: 0.38, ease: "easeOut" }}
                  >
                    <h1 className="text-2xl font-semibold tracking-tight font-display sm:text-3xl">
                      <span
                        style={{
                          background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                        }}
                      >
                        {metadata?.name ?? `RentX Booking #${tokenId}`}
                      </span>
                    </h1>
                  </motion.div>

                  <motion.div
                    className="relative mt-5"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.35, ease: "easeOut" }}
                  >
                    <div
                      ref={serviceDescriptionMeasureRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 top-0 -z-10 hidden max-h-[113.5px] overflow-hidden p-4 sm:block"
                      style={{ visibility: "hidden" }}
                    >
                      <div className="text-sm font-semibold">Service description</div>
                      {linkedServiceTitle && <div className="mt-1 text-sm font-medium">{linkedServiceTitle}</div>}
                      <p className="rx-muted mt-2 text-sm leading-relaxed break-words">
                        {linkedServiceDescriptionText}
                      </p>
                      <div className="rx-muted mt-3 text-[11px]">Click to open full description</div>
                    </div>

                    <div
                      className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/45 p-4 sm:max-h-[113.5px] sm:cursor-pointer sm:overflow-hidden sm:transition-colors sm:hover:border-[color:var(--gold)]/50"
                      onClick={openServiceDescriptionModal}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openServiceDescriptionModal();
                        }
                      }}
                      role={desktopViewport ? "button" : undefined}
                      tabIndex={desktopViewport ? 0 : undefined}
                      aria-haspopup={desktopViewport ? "dialog" : undefined}
                      aria-expanded={desktopViewport ? serviceDescriptionModalOpen : undefined}
                    >
                      <div className="text-sm font-semibold">Service description</div>
                      {linkedServiceTitle && <div className="mt-1 text-sm font-medium">{linkedServiceTitle}</div>}
                      {(!desktopViewport || !desktopServiceDescriptionTooLong) && (
                        <p className="rx-muted mt-2 text-sm leading-relaxed break-words">
                          {linkedServiceDescriptionText}
                        </p>
                      )}
                      {(desktopServiceDescriptionTooLong || !desktopViewport) && (
                        <div className="rx-muted mt-3 hidden text-[11px] sm:block">Click to open full description</div>
                      )}
                    </div>
                  </motion.div>

                  <motion.div
                    className="relative mt-6"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, duration: 0.35, ease: "easeOut" }}
                  >
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/45 p-4">
                      <div className="text-sm font-semibold">Traits</div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {visibleTraits.length > 0 ? (
                          visibleTraits.slice(0, 10).map((attr, index) => {
                            const traitType = traitLabel(attr.trait_type);
                            const rawValue = String(attr.value ?? "N/A");
                            const normalizedTraitType = normalizeTraitType(attr.trait_type);
                            const mappedServiceTypeValue =
                              normalizedTraitType === "servicetype"
                                ? (() => {
                                    const parsed = parseIntegerLike(attr.value);
                                    return parsed == null ? rawValue : serviceTypeLabel(parsed);
                                  })()
                                : rawValue;
                            const dateAwareValue =
                              normalizedTraitType === "start" || normalizedTraitType === "end"
                                ? formatDateLabelFromUnix(attr.value)
                                : mappedServiceTypeValue;
                            const normalizedPriceValue =
                              normalizedTraitType === "price"
                                ? formatTokenAmount(dateAwareValue, paymentDecimals)
                                : dateAwareValue;
                            const valueWithSymbol =
                              normalizedTraitType === "price" && normalizedPriceValue !== "N/A" && paymentSymbol !== "N/A"
                                ? `${normalizedPriceValue} ${paymentSymbol}`
                                : normalizedPriceValue;
                            const mobileValue =
                              normalizedTraitType === "provider"
                                ? shortAddr(rawValue)
                                : normalizedTraitType === "paymenttoken"
                                ? paymentSymbol
                                : valueWithSymbol;

                            return (
                              <motion.span
                                key={`${attr.trait_type ?? "trait"}-${index}`}
                                className="rx-pill"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25, delay: 0.18 + index * 0.03, ease: "easeOut" }}
                              >
                                <span className="sm:hidden">
                                  {traitType}: {mobileValue}
                                </span>
                                <span className="hidden sm:inline">
                                  {traitType}: {valueWithSymbol}
                                </span>
                              </motion.span>
                            );
                          })
                        ) : (
                          <span className="rx-muted text-sm">No onchain traits were published for this token.</span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.section>

            <motion.aside
              className="h-full xl:col-span-5"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: "easeOut", delay: 0.05 }}
            >
              <div className="rx-card relative flex h-full flex-col overflow-hidden p-5 sm:p-6">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(760px circle at 84% 10%, color-mix(in srgb, var(--gold) 22%, transparent), transparent 60%), radial-gradient(720px circle at 10% 86%, color-mix(in srgb, var(--gold2) 20%, transparent), transparent 62%)",
                  }}
                />
                {!reduceMotion && (
                  <motion.div
                    className="pointer-events-none absolute -inset-x-16 inset-y-0 opacity-30"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(160deg, color-mix(in srgb, var(--gold) 14%, transparent) 0 1px, transparent 1px 34px)",
                    }}
                    animate={{ x: [0, 24, 0], y: [0, -14, 0] }}
                    transition={{ duration: 7.4, repeat: Infinity, ease: "easeInOut" }}
                  />
                )}

                <div className="relative">
                <div className="text-lg font-semibold font-display">NFT stats</div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { label: "Token ID", value: `#${tokenId}` },
                    { label: "Service", value: serviceTypeLabel(ownedBooking.serviceType) },
                    { label: "Units", value: String(ownedBooking.units ?? "N/A") },
                    { label: "Traits", value: String(traits.length) },
                    { label: "Amount", value: `${amountLabel} ${paymentSymbol}` },
                    { label: "Booking", value: ownedBooking.bookingId ?? "N/A" },
                  ].map((item, index) => (
                    <motion.div
                      key={item.label}
                      className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/45 p-3"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, delay: 0.08 + index * 0.04, ease: "easeOut" }}
                    >
                      <div className="rx-muted text-xs">{item.label}</div>
                      <div className="mt-1 text-sm font-semibold break-words">{item.value}</div>
                    </motion.div>
                  ))}
                </div>

                <motion.div className="mt-5">
                  <div
                    className="rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/45 p-4 sm:cursor-pointer sm:transition-colors sm:hover:border-[color:var(--gold)]/50"
                    onClick={openServiceDetailsModal}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openServiceDetailsModal();
                      }
                    }}
                    role={desktopViewport ? "button" : undefined}
                    tabIndex={desktopViewport ? 0 : undefined}
                    aria-haspopup={desktopViewport ? "dialog" : undefined}
                    aria-expanded={desktopViewport ? serviceDetailsModalOpen : undefined}
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <MapPin size={15} className="text-[color:var(--gold)]" />
                      Service location and timeline
                    </div>

                    {desktopViewport ? (
                      <div className="mt-3 space-y-2 text-sm">
                        {shouldShowServiceLocationInfo && (
                          <div>
                            <div className="rx-muted text-xs">Location</div>
                            <div className="font-medium break-words">{linkedServiceLocationSummary}</div>
                          </div>
                        )}
                        <div>
                          <div className="rx-muted text-xs">Booking window</div>
                          <div className="font-medium break-words">{bookingWindowText}</div>
                        </div>
                        <div>
                          <div className="rx-muted text-xs">Record created</div>
                          <div className="font-medium break-words">{recordCreatedText}</div>
                        </div>
                        <div className="rx-muted hidden text-[11px] sm:block">Click to open full details</div>
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2 text-sm">
                        {shouldShowServiceLocationInfo && (
                          <div className="flex items-start gap-2">
                            <MapPin size={15} className="mt-[2px] shrink-0 text-[color:var(--gold)]" />
                            <div>
                              <div className="rx-muted text-xs">Location</div>
                              {hasLinkedServiceLocation ? (
                                <>
                                  {linkedServiceStreet && <div className="font-medium break-words">{linkedServiceStreet}</div>}
                                  {linkedServiceArea && <div className="rx-muted break-words">{linkedServiceArea}</div>}
                                </>
                              ) : (
                                <div className="font-medium break-words">{linkedServiceLocationText}</div>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="flex items-start gap-2">
                          <CalendarClock size={15} className="mt-[2px] shrink-0 text-[color:var(--gold)]" />
                          <div>
                            <div className="rx-muted text-xs">Booking window</div>
                            <div className="font-medium">{bookingWindowText}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Clock3 size={15} className="mt-[2px] shrink-0 text-[color:var(--gold)]" />
                          <div>
                            <div className="rx-muted text-xs">Record created</div>
                            <div className="font-medium">{recordCreatedText}</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>

                <motion.div
                  className="mt-5 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)]/45 p-4"
                >
                  <div className="text-sm font-semibold">References</div>
                  <div className="mt-3 space-y-3 text-xs">
                    {[
                      { label: "Provider", value: ownedBooking.provider ?? "N/A", key: "provider" },
                      { label: "Recipient", value: ownedBooking.recipient ?? "N/A", key: "recipient" },
                      { label: "OffchainRef", value: ownedBooking.offchainRef ?? "N/A", key: "offchainRef" },
                    ].map((item) => (
                      <div key={item.key} className="rounded-lg border border-[color:var(--border)] bg-[color:var(--bg)]/55 p-2.5">
                        <div className="rx-muted">{item.label}</div>
                        <div className="mt-1 break-all font-medium">{item.value}</div>
                        {item.value !== "N/A" && (
                          <button
                            type="button"
                            onClick={() => void copyValue(item.value, item.key)}
                            className="rx-btn rx-btn-ghost mt-2 px-2.5 py-1.5 text-[11px]"
                          >
                            <Copy size={12} />
                            {copiedField === item.key ? "Copied" : "Copy"}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>

                {metadataLoading && (
                  <div className="rx-muted mt-4 text-xs">Refreshing metadata...</div>
                )}
                {metadataError && (
                  <div className="mt-4 text-xs text-rose-500">{metadataError}</div>
                )}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </div>

      <AnimatePresence>
        {serviceDescriptionModalOpen && (
          <motion.div
            className="fixed inset-0 z-[140] hidden items-center justify-center p-6 sm:flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.button
              type="button"
              className="absolute inset-0"
              initial={{
                backgroundColor: "rgba(0, 0, 0, 0)",
                backdropFilter: "blur(0px)",
              }}
              animate={{
                backgroundColor: "rgba(0, 0, 0, 0.55)",
                backdropFilter: "blur(4px)",
                transition: {
                  duration: reduceMotion ? 0 : 0.34,
                  ease: "easeInOut",
                },
              }}
              exit={{
                backgroundColor: "rgba(0, 0, 0, 0)",
                backdropFilter: "blur(0px)",
                transition: {
                  duration: reduceMotion ? 0 : 0.22,
                  ease: "easeOut",
                },
              }}
              onClick={closeServiceDescriptionModal}
              aria-label="Close service description dialog"
            />

            <motion.div
              className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)]/95 shadow-[0_28px_88px_rgba(0,0,0,0.45)]"
              initial={{ opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              role="dialog"
              aria-modal="true"
              aria-label="Service description"
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(680px circle at 12% 12%, color-mix(in srgb, var(--gold) 22%, transparent), transparent 58%), radial-gradient(720px circle at 86% 84%, color-mix(in srgb, var(--gold2) 18%, transparent), transparent 62%)",
                }}
              />

              <div className="relative p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold">Service description</div>
                    {linkedServiceTitle && <div className="rx-muted mt-1 text-xs">{linkedServiceTitle}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={closeServiceDescriptionModal}
                    className="rx-btn rx-btn-ghost px-3 py-1.5 text-xs"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4 max-h-[68vh] overflow-y-auto rx-scrollbar-none pr-1">
                  <p className="text-sm leading-relaxed break-words sm:text-base">{linkedServiceDescriptionText}</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
        {serviceDetailsModalOpen && (
          <motion.div
            className="fixed inset-0 z-[140] hidden items-center justify-center p-6 sm:flex"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.button
              type="button"
              className="absolute inset-0"
              initial={{
                backgroundColor: "rgba(0, 0, 0, 0)",
                backdropFilter: "blur(0px)",
              }}
              animate={{
                backgroundColor: "rgba(0, 0, 0, 0.55)",
                backdropFilter: "blur(4px)",
                transition: {
                  duration: reduceMotion ? 0 : 0.34,
                  ease: "easeInOut",
                },
              }}
              exit={{
                backgroundColor: "rgba(0, 0, 0, 0)",
                backdropFilter: "blur(0px)",
                transition: {
                  duration: reduceMotion ? 0 : 0.22,
                  ease: "easeOut",
                },
              }}
              onClick={closeServiceDetailsModal}
              aria-label="Close service details dialog"
            />

            <motion.div
              className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)]/95 shadow-[0_28px_88px_rgba(0,0,0,0.45)]"
              initial={{ opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.98 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              role="dialog"
              aria-modal="true"
              aria-label="Service location and timeline"
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(680px circle at 12% 12%, color-mix(in srgb, var(--gold) 22%, transparent), transparent 58%), radial-gradient(720px circle at 86% 84%, color-mix(in srgb, var(--gold2) 18%, transparent), transparent 62%)",
                }}
              />

              <div className="relative p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-base font-semibold">Service location and timeline</div>
                    {linkedServiceTitle && <div className="rx-muted mt-1 text-xs">{linkedServiceTitle}</div>}
                  </div>
                  <button
                    type="button"
                    onClick={closeServiceDetailsModal}
                    className="rx-btn rx-btn-ghost px-3 py-1.5 text-xs"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4 max-h-[68vh] space-y-4 overflow-y-auto rx-scrollbar-none pr-1 text-sm sm:text-base">
                  {shouldShowServiceLocationInfo && (
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/55 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <MapPin size={15} className="text-[color:var(--gold)]" />
                        Service location
                      </div>
                      {hasLinkedServiceLocation ? (
                        <div className="mt-3 space-y-1.5 text-sm">
                          {linkedServiceStreet && <div className="font-medium break-words">{linkedServiceStreet}</div>}
                          {linkedServiceArea && <div className="rx-muted break-words">{linkedServiceArea}</div>}
                        </div>
                      ) : (
                        <div className="rx-muted mt-3 text-sm">{linkedServiceLocationText}</div>
                      )}
                    </div>
                  )}

                  <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/55 p-4">
                    <div className="text-sm font-semibold">Timeline</div>
                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <CalendarClock size={15} className="mt-[2px] shrink-0 text-[color:var(--gold)]" />
                        <div>
                          <div className="rx-muted text-xs">Booking window</div>
                          <div className="font-medium">{bookingWindowText}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Clock3 size={15} className="mt-[2px] shrink-0 text-[color:var(--gold)]" />
                        <div>
                          <div className="rx-muted text-xs">Record created</div>
                          <div className="font-medium">{recordCreatedText}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
