"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ethers } from "ethers";
import {
  ArrowLeft,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock3,
  Copy,
  KeyRound,
  Moon,
  Sun,
  Ticket,
  UserRound,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatDateLabelFromUnix } from "@/lib/date-display";

type ProfileTab = "me" | "bookings" | "nfts";
type ProfileSidebarIconKey = ProfileTab;

type ProfileSidebarIconMotion = {
  animation: {
    x?: number[];
    y?: number[];
    rotate?: number[];
    scale?: number[];
  };
  duration: number;
  repeatDelay?: number;
  transformOrigin?: string;
};

const PROFILE_SIDEBAR_ICON_IDLE_ANIMATION = { x: 0, y: 0, rotate: 0, scale: 1 };
const PROFILE_SIDEBAR_ICON_HOVER_MOTION: Record<ProfileSidebarIconKey, ProfileSidebarIconMotion> = {
  me: {
    animation: { y: [0, -1.5, 0], scale: [1, 1.05, 1] },
    duration: 1.05,
    repeatDelay: 0.26,
    transformOrigin: "50% 100%",
  },
  bookings: {
    animation: { y: [0, -1.2, 0], rotate: [0, -4, 3, 0], scale: [1, 1.03, 1] },
    duration: 1.2,
    repeatDelay: 0.3,
    transformOrigin: "50% 85%",
  },
  nfts: {
    animation: { rotate: [0, -7, 5, 0], scale: [1, 1.05, 1] },
    duration: 1.22,
    repeatDelay: 0.3,
  },
};

function ProfileSidebarAnimatedIcon({
  item,
  hoveredItem,
  className,
  children,
}: {
  item: ProfileSidebarIconKey;
  hoveredItem: ProfileSidebarIconKey | null;
  className?: string;
  children: React.ReactNode;
}) {
  const isHovered = hoveredItem === item;
  const motionConfig = PROFILE_SIDEBAR_ICON_HOVER_MOTION[item];

  return (
    <motion.span
      className={className}
      style={{ display: "inline-flex", transformOrigin: motionConfig.transformOrigin ?? "50% 50%" }}
      animate={isHovered ? motionConfig.animation : PROFILE_SIDEBAR_ICON_IDLE_ANIMATION}
      transition={
        isHovered
          ? {
              duration: motionConfig.duration,
              ease: "easeInOut",
              repeat: Infinity,
              repeatType: "loop",
              repeatDelay: motionConfig.repeatDelay ?? 0,
            }
          : { duration: 0.18, ease: "easeOut" }
      }
    >
      {children}
    </motion.span>
  );
}

type Booking = {
  _id?: string;
  bookingId?: string;
  offchainRef?: string;
  serviceType?: number;
  serviceId?: string;
  service_id?: string;
  serviceName?: string;
  service_name?: string;
  serviceTitle?: string;
  title?: string;
  service?:
    | {
        _id?: string;
        title?: string;
      }
    | string
    | null;
  serviceSnapshot?:
    | {
        _id?: string;
        title?: string;
      }
    | string
    | null;
  item?:
    | {
        serviceId?: string;
        service_id?: string;
        title?: string;
      }
    | Array<{
        serviceId?: string;
        service_id?: string;
        title?: string;
      }>
    | null;
  items?: Array<
    | {
        serviceId?: string;
        service_id?: string;
        title?: string;
      }
    | null
  >;
  quoteItem?:
    | {
        serviceId?: string;
        service_id?: string;
        title?: string;
      }
    | Array<{
        serviceId?: string;
        service_id?: string;
        title?: string;
      }>
    | null;
  quoteItems?: Array<{
    serviceId?: string;
    service_id?: string;
    title?: string;
  } | null>;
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
};

type MetadataAttribute = { trait_type?: string; value?: unknown };
type NftMetadata = {
  name?: string;
  description?: string;
  attributes?: MetadataAttribute[];
  properties?: Record<string, unknown>;
};
type RefundRequestFeedback = { kind: "success" | "error"; message: string };

const PROFILE_BOOKINGS_CACHE_TTL_MS = 20_000;
const NFT_CARD_DESCRIPTION_MAX_LENGTH = 140;

type ProfileBookingsCacheEntry = {
  bookings: Booking[];
  cachedAt: number;
};

const profileBookingsCache = new Map<string, ProfileBookingsCacheEntry>();
const profileNftMetadataCache = new Map<string, Record<string, NftMetadata>>();
const profileServiceTitleCache = new Map<string, string | null>();

const ERC20_METADATA_ABI = ["function symbol() view returns (string)", "function decimals() view returns (uint8)"] as const;

const TAB_META: Record<
  ProfileTab,
  { title: string; subtitle: string; path: string; icon: React.ComponentType<{ size?: number }> }
> = {
  me: {
    title: "Profile",
    subtitle: "General account and wallet data",
    path: "/profile/me",
    icon: UserRound,
  },
  bookings: {
    title: "Bookings",
    subtitle: "Bookings linked to your wallet address",
    path: "/profile/bookings",
    icon: CalendarClock,
  },
  nfts: {
    title: "NFTs",
    subtitle: "Purchased booking NFTs with live metadata",
    path: "/profile/nfts",
    icon: Ticket,
  },
};

function shortAddr(value?: string | null) {
  if (!value || !value.startsWith("0x") || value.length < 10) return value ?? "N/A";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function formatEpoch(value?: number) {
  return formatDateLabelFromUnix(value);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function firstRecordFrom(value: unknown): Record<string, unknown> | null {
  const direct = asRecord(value);
  if (direct) return direct;
  if (!Array.isArray(value)) return null;
  for (const entry of value) {
    const record = asRecord(entry);
    if (record) return record;
  }
  return null;
}

function firstNonEmptyString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return null;
}

function truncateText(value: string, maxLength: number) {
  if (maxLength <= 0) return "";
  if (value.length <= maxLength) return value;
  if (maxLength <= 3) return value.slice(0, maxLength);
  return `${value.slice(0, maxLength - 3).trimEnd()}...`;
}

function resolveBookingServiceId(booking: Booking): string | null {
  const bookingRecord = booking as Record<string, unknown>;
  const service = firstRecordFrom(bookingRecord.service) ?? firstRecordFrom(bookingRecord.serviceSnapshot);
  const item = firstRecordFrom(bookingRecord.item) ?? firstRecordFrom(bookingRecord.items);
  const quoteItem = firstRecordFrom(bookingRecord.quoteItem) ?? firstRecordFrom(bookingRecord.quoteItems);

  return firstNonEmptyString(
    booking.serviceId,
    booking.service_id,
    bookingRecord.service,
    bookingRecord.serviceSnapshot,
    service?._id,
    item?.serviceId,
    item?.service_id,
    quoteItem?.serviceId,
    quoteItem?.service_id
  );
}

function resolveBookingServiceName(booking: Booking, serviceTitleById?: Record<string, string>): string | null {
  const bookingRecord = booking as Record<string, unknown>;
  const service = firstRecordFrom(bookingRecord.service) ?? firstRecordFrom(bookingRecord.serviceSnapshot);
  const item = firstRecordFrom(bookingRecord.item) ?? firstRecordFrom(bookingRecord.items);
  const quoteItem = firstRecordFrom(bookingRecord.quoteItem) ?? firstRecordFrom(bookingRecord.quoteItems);
  const serviceId = resolveBookingServiceId(booking);

  return firstNonEmptyString(
    booking.title,
    bookingRecord.title,
    service?.title,
    service?.name,
    item?.title,
    item?.name,
    quoteItem?.title,
    quoteItem?.name,
    booking.serviceName,
    booking.service_name,
    booking.serviceTitle,
    serviceId ? serviceTitleById?.[serviceId] : null
  );
}

function statusClass(status?: string) {
  const s = String(status ?? "").toUpperCase();
  if (s === "CONFIRMED" || s === "FULFILLED") return "text-emerald-500";
  if (s === "PENDING") return "text-amber-500";
  if (s === "CANCELLED" || s === "REFUNDED") return "text-rose-500";
  return "text-[color:var(--text)]";
}

function serviceTypeLabel(type?: number) {
  if (type === 0) return "Buy";
  if (type === 1) return "Rent (Daily)";
  if (type === 2) return "Rent (Monthly)";
  if (type === 3) return "Flights";
  if (type === 4) return "Activities";
  return "Unknown";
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

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function isValidOffchainRef(value?: string) {
  return /^0x[a-fA-F0-9]{64}$/.test(String(value ?? "").trim());
}

function normalizeTokenAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^0x0+$/i.test(raw)) return ethers.ZeroAddress;
  if (ethers.isAddress(raw)) return ethers.getAddress(raw);
  return raw;
}

function normalizeWalletAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  return raw.length > 0 ? raw : null;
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

function getInjectedEip1193Provider(): ethers.Eip1193Provider | null {
  const ethereum = (window as Window & { ethereum?: unknown }).ethereum;
  if (!ethereum || typeof ethereum !== "object") return null;
  if (!("request" in ethereum) || typeof (ethereum as { request?: unknown }).request !== "function") return null;
  return ethereum as ethers.Eip1193Provider;
}

function nativeSymbolForChain(chainId?: bigint) {
  if (chainId === 137n || chainId === 80001n || chainId === 80002n) return "POL";
  if (chainId === 56n || chainId === 97n) return "BNB";
  if (chainId === 43114n || chainId === 43113n) return "AVAX";
  return "ETH";
}

function safeTokenDecimals(value: unknown, fallback = 18) {
  const parsed =
    typeof value === "bigint" ? Number(value) : typeof value === "number" ? value : Number.NaN;
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 255) return fallback;
  return parsed;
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

export default function ProfileShell({
  activeTab,
  currentPage = 1,
  initialAuthed = false,
}: {
  activeTab: ProfileTab;
  currentPage?: number;
  initialAuthed?: boolean;
}) {
  const router = useRouter();
  const { authed, user, ready, refresh } = useAuth();
  const effectiveAuthed = ready ? authed : authed || initialAuthed;
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const [bookingsLoading, setBookingsLoading] = React.useState(false);
  const [bookingsFetched, setBookingsFetched] = React.useState(false);
  const [bookingsError, setBookingsError] = React.useState<string | null>(null);
  const [bookings, setBookings] = React.useState<Booking[]>([]);
  const [serviceTitleById, setServiceTitleById] = React.useState<Record<string, string>>({});
  const [refundRequestLoadingByRef, setRefundRequestLoadingByRef] = React.useState<Record<string, boolean>>({});
  const [refundRequestDoneByRef, setRefundRequestDoneByRef] = React.useState<Record<string, boolean>>({});
  const [refundRequestFeedbackByRef, setRefundRequestFeedbackByRef] = React.useState<Record<string, RefundRequestFeedback>>({});

  const [nftsLoading, setNftsLoading] = React.useState(false);
  const [nftsError, setNftsError] = React.useState<string | null>(null);
  const [nftMetadata, setNftMetadata] = React.useState<Record<string, NftMetadata>>({});
  const [tokenSymbolByAddress, setTokenSymbolByAddress] = React.useState<Record<string, string>>({});
  const [tokenDecimalsByAddress, setTokenDecimalsByAddress] = React.useState<Record<string, number>>({});
  const [nativeTokenSymbol, setNativeTokenSymbol] = React.useState("ETH");
  const [copiedField, setCopiedField] = React.useState<string | null>(null);
  const [walletLinkLoading, setWalletLinkLoading] = React.useState(false);
  const [walletLinkError, setWalletLinkError] = React.useState<string | null>(null);
  const [walletLinkSuccess, setWalletLinkSuccess] = React.useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [passwordUpdateLoading, setPasswordUpdateLoading] = React.useState(false);
  const [passwordUpdateError, setPasswordUpdateError] = React.useState<string | null>(null);
  const [passwordUpdateSuccess, setPasswordUpdateSuccess] = React.useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [mobileNavPrefLoaded, setMobileNavPrefLoaded] = React.useState(false);
  const [mobileNavTransitionsEnabled, setMobileNavTransitionsEnabled] = React.useState(false);
  const [hoveredSidebarItem, setHoveredSidebarItem] = React.useState<ProfileSidebarIconKey | null>(null);
  const listViewportRef = React.useRef<HTMLDivElement | null>(null);
  const [itemsPerPage, setItemsPerPage] = React.useState(1);
  const prevItemsPerPageRef = React.useRef(1);
  const pendingSidebarLayoutRemapRef = React.useRef(false);

  React.useEffect(() => setMounted(true), []);
  React.useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("profile-mobile-nav-open");
    setMobileNavOpen(saved === null ? true : saved === "1");
    setMobileNavPrefLoaded(true);
  }, []);
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!mobileNavPrefLoaded) return;
    window.localStorage.setItem("profile-mobile-nav-open", mobileNavOpen ? "1" : "0");
  }, [mobileNavOpen, mobileNavPrefLoaded]);
  React.useEffect(() => {
    if (!mobileNavPrefLoaded) return;
    const raf = window.requestAnimationFrame(() => setMobileNavTransitionsEnabled(true));
    return () => window.cancelAnimationFrame(raf);
  }, [mobileNavPrefLoaded]);

  const walletAddress = normalizeWalletAddress(user?.wallet_address ?? null);
  const hasWallet = Boolean(walletAddress);
  const isDark =
    mounted &&
    (theme === "dark" ||
      (theme === "system" &&
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-color-scheme: dark)").matches));
  const fallbackNftImageSrc = isDark
    ? "/images/realchainx-nft-universal.svg"
    : "/images/realchainx-nft-universal-light.svg";

  React.useEffect(() => {
    if (!ready) return;

    if (!authed || !hasWallet) {
      setBookings([]);
      setServiceTitleById({});
      setBookingsError(null);
      setBookingsLoading(false);
      setBookingsFetched(true);
      return;
    }

    if (activeTab !== "bookings" && activeTab !== "nfts") return;

    const walletKey = String(walletAddress).toLowerCase();
    const cachedBookings = profileBookingsCache.get(walletKey);
    const canUseCachedBookings = activeTab !== "nfts";
    if (canUseCachedBookings && cachedBookings && Date.now() - cachedBookings.cachedAt <= PROFILE_BOOKINGS_CACHE_TTL_MS) {
      setBookings(cachedBookings.bookings);
      setBookingsError(null);
      setBookingsLoading(false);
      setBookingsFetched(true);
      return;
    }

    let cancelled = false;
    async function loadBookings() {
      if (!cancelled) setBookingsFetched(false);
      setBookingsLoading(true);
      setBookingsError(null);
      try {
        const res = await fetch(`/api/quotes/bookings/bought/${walletAddress}`, { cache: "no-store" });
        const data = (await res.json().catch(() => ({}))) as { error?: string; bookings?: Booking[] };
        if (!res.ok) {
          throw new Error(String(data?.error ?? "Failed to fetch bookings"));
        }
        if (!cancelled) {
          const nextBookings = Array.isArray(data?.bookings) ? data.bookings : [];
          profileBookingsCache.set(walletKey, { bookings: nextBookings, cachedAt: Date.now() });
          setBookings(nextBookings);
        }
      } catch (error: unknown) {
        if (!cancelled) setBookingsError(getErrorMessage(error, "Failed to fetch bookings"));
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
  }, [activeTab, authed, hasWallet, ready, walletAddress]);

  React.useEffect(() => {
    if (!ready || !authed || bookings.length === 0) return;

    const linkedTitlesFromCache: Record<string, string> = {};
    const pendingServiceIds = new Set<string>();

    for (const booking of bookings) {
      const resolvedTitle = resolveBookingServiceName(booking);
      if (resolvedTitle) continue;

      const serviceId = resolveBookingServiceId(booking);
      if (!serviceId) continue;

      const cachedTitle = profileServiceTitleCache.get(serviceId);
      if (cachedTitle === undefined) {
        pendingServiceIds.add(serviceId);
        continue;
      }
      if (cachedTitle) {
        linkedTitlesFromCache[serviceId] = cachedTitle;
      }
    }

    if (Object.keys(linkedTitlesFromCache).length > 0) {
      setServiceTitleById((prev) => ({ ...prev, ...linkedTitlesFromCache }));
    }

    if (pendingServiceIds.size === 0) return;

    let cancelled = false;
    async function loadMissingServiceTitles() {
      const resolved = await Promise.all(
        Array.from(pendingServiceIds).map(async (serviceId) => {
          try {
            const res = await fetch(`/api/services/${encodeURIComponent(serviceId)}`, { cache: "no-store" });
            const data = (await res.json().catch(() => ({}))) as { service?: unknown } & Record<string, unknown>;
            if (!res.ok) throw new Error("Failed to load linked service");

            const servicePayload =
              asRecord(data.service) ??
              asRecord(data.data) ??
              firstRecordFrom(data.services) ??
              asRecord(data);
            const title = firstNonEmptyString(servicePayload?.title, servicePayload?.name);
            profileServiceTitleCache.set(serviceId, title);
            return { serviceId, title };
          } catch {
            profileServiceTitleCache.set(serviceId, null);
            return { serviceId, title: null };
          }
        })
      );

      if (cancelled) return;

      const nextTitles: Record<string, string> = {};
      for (const entry of resolved) {
        if (entry.title) nextTitles[entry.serviceId] = entry.title;
      }

      if (Object.keys(nextTitles).length > 0) {
        setServiceTitleById((prev) => ({ ...prev, ...nextTitles }));
      }
    }

    void loadMissingServiceTitles();
    return () => {
      cancelled = true;
    };
  }, [authed, bookings, ready]);

  const bookingsWithTokenIds = React.useMemo(() => {
    return bookings.filter((booking) => {
      const tokenId = normalizeTokenId(booking.tokenId);
      if (!tokenId) return false;
      try {
        return BigInt(tokenId) > 0n;
      } catch {
        return false;
      }
    });
  }, [bookings]);

  const normalizedPage = Number.isFinite(currentPage) && currentPage > 0 ? Math.floor(currentPage) : 1;
  const isBookingsTab = activeTab === "bookings";
  const isNftsTab = activeTab === "nfts";
  const paginatedItems = isBookingsTab ? bookings : bookingsWithTokenIds;

  const totalPages = React.useMemo(() => {
    return Math.max(1, Math.ceil(paginatedItems.length / Math.max(1, itemsPerPage)));
  }, [itemsPerPage, paginatedItems.length]);

  const safePage = Math.min(normalizedPage, totalPages);
  const canNormalizePage = (isBookingsTab || isNftsTab) && bookingsFetched;

  React.useEffect(() => {
    if (!isBookingsTab && !isNftsTab) return;
    if (!canNormalizePage) return;
    if (normalizedPage === safePage) return;
    const base = activeTab === "bookings" ? "/profile/bookings" : "/profile/nfts";
    router.replace(safePage <= 1 ? base : `${base}/${safePage}`);
  }, [activeTab, canNormalizePage, isBookingsTab, isNftsTab, normalizedPage, router, safePage]);

  React.useEffect(() => {
    if (!isBookingsTab && !isNftsTab) return;

    function recalculateItemsPerPage() {
      const viewport = listViewportRef.current;
      if (!viewport) return;
      const sampleCard = viewport.querySelector<HTMLElement>("[data-page-card]");
      const viewportHeight = viewport.clientHeight;
      const sampleCardHeight = sampleCard?.getBoundingClientRect().height ?? (isNftsTab ? 330 : 265);
      const gap = isNftsTab ? 20 : 16;

      const width = window.innerWidth;
      const columns = isBookingsTab ? (width >= 1280 ? 2 : 1) : width >= 1280 ? 3 : width >= 768 ? 2 : 1;

      const rowHeight = sampleCardHeight + gap;
      const rows = Math.max(1, Math.floor((viewportHeight + gap) / rowHeight));
      const minimumItems = (isBookingsTab || isNftsTab) && width < 1280 && !mobileNavOpen ? 2 : 1;
      setItemsPerPage(Math.max(minimumItems, rows * columns));
    }

    recalculateItemsPerPage();
    window.addEventListener("resize", recalculateItemsPerPage);
    return () => window.removeEventListener("resize", recalculateItemsPerPage);
  }, [isBookingsTab, isNftsTab, safePage, bookings.length, bookingsWithTokenIds.length, mobileNavOpen]);

  React.useEffect(() => {
    const prevItemsPerPage = Math.max(1, prevItemsPerPageRef.current);
    const nextItemsPerPage = Math.max(1, itemsPerPage);
    const sidebarTogglePending = pendingSidebarLayoutRemapRef.current;

    if (prevItemsPerPage === nextItemsPerPage) {
      if (sidebarTogglePending) pendingSidebarLayoutRemapRef.current = false;
      return;
    }

    prevItemsPerPageRef.current = nextItemsPerPage;

    if (!sidebarTogglePending) return;
    pendingSidebarLayoutRemapRef.current = false;

    if (!bookingsFetched) return;
    if (!isBookingsTab && !isNftsTab) return;

    const firstVisibleIndex = (normalizedPage - 1) * prevItemsPerPage;
    const remappedPage = Math.floor(firstVisibleIndex / nextItemsPerPage) + 1;
    if (remappedPage === normalizedPage) return;

    const base = activeTab === "bookings" ? "/profile/bookings" : "/profile/nfts";
    router.replace(remappedPage <= 1 ? base : `${base}/${remappedPage}`);
  }, [activeTab, bookingsFetched, isBookingsTab, isNftsTab, itemsPerPage, mobileNavOpen, normalizedPage, router]);

  const pageStart = (safePage - 1) * Math.max(1, itemsPerPage);
  const pageEnd = pageStart + Math.max(1, itemsPerPage);
  const visibleBookings = React.useMemo(() => bookings.slice(pageStart, pageEnd), [bookings, pageEnd, pageStart]);
  const visibleNfts = React.useMemo(
    () => bookingsWithTokenIds.slice(pageStart, pageEnd),
    [bookingsWithTokenIds, pageEnd, pageStart]
  );

  function pageHref(page: number) {
    const target = Math.max(1, page);
    if (activeTab === "bookings") {
      return target <= 1 ? "/profile/bookings" : `/profile/bookings/${target}`;
    }
    if (activeTab === "nfts") {
      return target <= 1 ? "/profile/nfts" : `/profile/nfts/${target}`;
    }
    return TAB_META[activeTab].path;
  }

  const pageLinks = React.useMemo(() => {
    if (totalPages <= 1) return [1];
    const pages = new Set<number>([1, totalPages, safePage - 1, safePage, safePage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  }, [safePage, totalPages]);

  React.useEffect(() => {
    if (activeTab !== "nfts" || bookingsWithTokenIds.length === 0 || !walletAddress) {
      setNftsError(null);
      setNftsLoading(false);
      return;
    }

    const walletKey = walletAddress.toLowerCase();
    const cachedMetadata = profileNftMetadataCache.get(walletKey) ?? {};
    const missingTokenIds = bookingsWithTokenIds
      .map((booking) => normalizeTokenId(booking.tokenId))
      .filter((tokenId): tokenId is string => Boolean(tokenId))
      .filter((tokenId) => !(tokenId in cachedMetadata));

    if (missingTokenIds.length === 0) {
      setNftMetadata(cachedMetadata);
      setNftsError(null);
      setNftsLoading(false);
      return;
    }

    let cancelled = false;
    async function loadMetadata() {
      setNftsLoading(true);
      setNftsError(null);
      setNftMetadata(cachedMetadata);
      try {
        const pairs = await Promise.all(
          missingTokenIds.map(async (tokenId) => {
            const res = await fetch(`/api/metadata/${tokenId}`, { cache: "no-store" });
            const json = (await res.json().catch(() => ({}))) as NftMetadata;
            if (!res.ok) {
              throw new Error(`Metadata unavailable for token #${tokenId}`);
            }
            return [tokenId, json] as const;
          })
        );
        if (!cancelled) {
          const merged = { ...cachedMetadata, ...Object.fromEntries(pairs) };
          profileNftMetadataCache.set(walletKey, merged);
          setNftMetadata(merged);
        }
      } catch (error: unknown) {
        if (!cancelled) setNftsError(getErrorMessage(error, "Failed to fetch NFT metadata"));
      } finally {
        if (!cancelled) setNftsLoading(false);
      }
    }

    void loadMetadata();
    return () => {
      cancelled = true;
    };
  }, [activeTab, bookingsWithTokenIds, walletAddress]);

  React.useEffect(() => {
    if (activeTab !== "nfts" || bookingsWithTokenIds.length === 0) {
      setTokenSymbolByAddress({});
      setTokenDecimalsByAddress({});
      setNativeTokenSymbol("ETH");
      return;
    }

    let cancelled = false;

    async function loadTokenSymbols() {
      const tokens = new Set<string>();
      for (const booking of bookingsWithTokenIds) {
        const token = normalizeTokenAddress(booking.paymentToken);
        if (token) tokens.add(token);
      }

      if (tokens.size === 0) {
        if (!cancelled) {
          setTokenSymbolByAddress({});
          setTokenDecimalsByAddress({});
        }
        return;
      }

      const ethereum = getInjectedEip1193Provider();
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? "";
      const provider = ethereum
        ? new ethers.BrowserProvider(ethereum)
        : rpcUrl
        ? new ethers.JsonRpcProvider(rpcUrl)
        : null;

      let chainId: bigint | undefined;
      if (provider) {
        try {
          const network = await provider.getNetwork();
          chainId = network.chainId;
        } catch {}
      }

      const nextNativeSymbol = nativeSymbolForChain(chainId);
      const nextSymbols: Record<string, string> = {};
      const nextDecimals: Record<string, number> = {};

      await Promise.all(
        Array.from(tokens).map(async (token) => {
          if (token === ethers.ZeroAddress) {
            nextSymbols[token] = nextNativeSymbol;
            nextDecimals[token] = 18;
            return;
          }

          if (!ethers.isAddress(token)) {
            nextSymbols[token] = shortAddr(token);
            nextDecimals[token] = 18;
            return;
          }

          if (!provider) {
            nextSymbols[token] = shortAddr(token);
            nextDecimals[token] = 18;
            return;
          }

          try {
            const contract = new ethers.Contract(token, ERC20_METADATA_ABI, provider);
            const [symbolRaw, decimalsRaw] = await Promise.all([
              contract.symbol().catch(() => null),
              contract.decimals().catch(() => null),
            ]);
            const symbol = String(symbolRaw ?? "").trim();
            nextSymbols[token] = symbol || shortAddr(token);
            nextDecimals[token] = safeTokenDecimals(decimalsRaw, 18);
          } catch {
            nextSymbols[token] = shortAddr(token);
            nextDecimals[token] = 18;
          }
        })
      );

      if (!cancelled) {
        setNativeTokenSymbol(nextNativeSymbol);
        setTokenSymbolByAddress(nextSymbols);
        setTokenDecimalsByAddress(nextDecimals);
      }
    }

    void loadTokenSymbols();
    return () => {
      cancelled = true;
    };
  }, [activeTab, bookingsWithTokenIds]);

  const tabInfo = TAB_META[activeTab];

  async function copyWalletAddress() {
    if (!walletAddress) return;
    const field = "walletAddress";
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1200);
    } catch {
      setCopiedField(null);
    }
  }

  async function requestRefundForBooking(booking: Booking) {
    const offchainRef = String(booking.offchainRef ?? "").trim();
    if (!isValidOffchainRef(offchainRef)) return;
    if (refundRequestLoadingByRef[offchainRef] || refundRequestDoneByRef[offchainRef]) return;

    setRefundRequestLoadingByRef((prev) => ({ ...prev, [offchainRef]: true }));
    setRefundRequestFeedbackByRef((prev) => {
      const next = { ...prev };
      delete next[offchainRef];
      return next;
    });

    try {
      const res = await fetch("/api/refunds/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offchainRef }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(String(data?.error ?? "Failed to request refund"));
      }

      setRefundRequestDoneByRef((prev) => ({ ...prev, [offchainRef]: true }));
      setRefundRequestFeedbackByRef((prev) => ({
        ...prev,
        [offchainRef]: {
          kind: "success",
          message: "Refund request submitted. Status is now pending admin review.",
        },
      }));
    } catch (error: unknown) {
      setRefundRequestFeedbackByRef((prev) => ({
        ...prev,
        [offchainRef]: {
          kind: "error",
          message: getErrorMessage(error, "Failed to request refund"),
        },
      }));
    } finally {
      setRefundRequestLoadingByRef((prev) => ({ ...prev, [offchainRef]: false }));
    }
  }

  async function linkWalletAddress() {
    if (walletLinkLoading) return;
    setWalletLinkLoading(true);
    setWalletLinkError(null);
    setWalletLinkSuccess(null);
    try {
      const hadWallet = hasWallet;
      const ethereum = getInjectedEip1193Provider();
      if (!ethereum) {
        throw new Error("No wallet found. Install an EIP-1193 wallet.");
      }

      const browser = new ethers.BrowserProvider(ethereum);
      await browser.send("eth_requestAccounts", []);
      const signer = await browser.getSigner();
      const signerAddress = ethers.getAddress(await signer.getAddress());
      if (walletAddress && signerAddress.toLowerCase() === walletAddress.toLowerCase()) {
        setWalletLinkSuccess("This wallet is already linked to your account.");
        return;
      }

      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet_address: signerAddress }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(String(data?.error ?? "Failed to link wallet"));
      }

      await refresh();
      setWalletLinkSuccess(hadWallet ? "Wallet address updated." : "Wallet linked successfully.");
    } catch (error: unknown) {
      setWalletLinkError(getErrorMessage(error, "Failed to link wallet"));
    } finally {
      setWalletLinkLoading(false);
    }
  }

  async function updatePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordUpdateLoading) return;

    setPasswordUpdateError(null);
    setPasswordUpdateSuccess(null);

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordUpdateError("Fill in current password, new password, and confirmation.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordUpdateError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordUpdateError("New password and confirmation do not match.");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordUpdateError("New password must be different from current password.");
      return;
    }

    setPasswordUpdateLoading(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(String(data?.error ?? "Failed to update password"));
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordUpdateSuccess("Password updated successfully.");
    } catch (error: unknown) {
      setPasswordUpdateError(getErrorMessage(error, "Failed to update password"));
    } finally {
      setPasswordUpdateLoading(false);
    }
  }

  function profileSidebarHoverHandlers(item: ProfileSidebarIconKey) {
    return {
      onMouseEnter: () => setHoveredSidebarItem(item),
      onMouseLeave: () => setHoveredSidebarItem((current) => (current === item ? null : current)),
      onFocus: () => setHoveredSidebarItem(item),
      onBlur: () => setHoveredSidebarItem((current) => (current === item ? null : current)),
    };
  }

  if (!effectiveAuthed) {
    return (
      <div className="min-h-screen bg-[color:var(--bg)] grid place-items-center px-6">
        <div className="rx-card p-6 max-w-md text-center">
          <div className="text-lg font-semibold font-display">Session expired</div>
          <div className="rx-muted mt-2 text-sm">Please sign in again to access your profile.</div>
          <button className="rx-btn rx-btn-primary mt-5 w-full" onClick={() => router.push("/auth/login")} type="button">
            Go to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-y-auto bg-[color:var(--bg)] lg:h-screen lg:overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(900px circle at 15% 10%, rgba(242,201,76,0.18), transparent 55%), radial-gradient(900px circle at 85% 20%, rgba(200,155,44,0.12), transparent 60%)",
        }}
      />

      <div className="flex min-h-screen w-full flex-col overflow-visible lg:h-screen lg:overflow-hidden lg:flex-row">
        <aside className="w-full shrink-0 border-b border-[color:var(--border)] bg-[color:var(--surface)]/60 backdrop-blur-xl lg:h-screen lg:w-[300px] lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col px-3 py-4">
            <div className="flex items-center justify-between gap-3 px-2">
              <div>
                <div className="text-sm font-semibold font-display">Profile navigation</div>
                <div className="rx-muted text-xs">Menu</div>
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <Link
                  className="rx-btn rx-btn-ghost px-3 py-2"
                  href="/dashboard"
                  aria-label="Go to dashboard"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
                <button
                  type="button"
                  className="rx-btn rx-btn-ghost px-3 py-2"
                  onClick={() => {
                    pendingSidebarLayoutRemapRef.current = true;
                    setMobileNavOpen((v) => !v);
                  }}
                  aria-label={mobileNavOpen ? "Collapse menu" : "Expand menu"}
                >
                  {mobileNavOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
              </div>
            </div>

            <div
              className={[
                "overflow-hidden lg:flex lg:h-full lg:flex-col",
                mobileNavTransitionsEnabled ? "transition-[max-height,opacity] duration-300 ease-out" : "transition-none",
                mobileNavOpen ? "max-h-[560px] opacity-100" : "max-h-0 opacity-0 lg:max-h-none lg:opacity-100",
                "lg:max-h-none lg:opacity-100",
              ].join(" ")}
            >
              <div className="mt-4 px-2">
                <Link className="hidden w-full justify-start px-3 py-2.5 lg:inline-flex rx-btn rx-btn-ghost" href="/dashboard">
                  <ArrowLeft size={16} />
                  Dashboard
                </Link>
              </div>

              <div className="mt-4 space-y-2.5 px-2">
                {(Object.keys(TAB_META) as ProfileTab[]).map((key) => {
                  const meta = TAB_META[key];
                  const isActive = activeTab === key;
                  const Icon = meta.icon;
                  return (
                    <Link
                      key={key}
                      href={meta.path}
                      className={`block w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                        isActive ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]" : "hover:bg-[color:var(--bg)]/40"
                      }`}
                      {...profileSidebarHoverHandlers(key)}
                    >
                      <div className="flex items-center gap-3 font-semibold">
                        <ProfileSidebarAnimatedIcon item={key} hoveredItem={hoveredSidebarItem} className="shrink-0">
                          <Icon size={18} />
                        </ProfileSidebarAnimatedIcon>
                        <span>{meta.title}</span>
                      </div>
                      <div className="rx-muted mt-1 text-xs">{meta.subtitle}</div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 px-2 pb-2 lg:mt-auto">
                <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4">
                  <div className="text-xs rx-muted">Wallet</div>
                  <div className="mt-1 text-sm font-semibold">{shortAddr(walletAddress)}</div>
                  <div className="rx-muted mt-2 text-xs">
                    {hasWallet ? "Used for booking lookup and NFT metadata." : "Connect wallet from account settings."}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--bg)]/70 backdrop-blur-xl">
            <div className="px-4 py-3 sm:px-6 sm:py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xl font-semibold font-display sm:text-2xl">{tabInfo.title}</div>
                  <div className="rx-muted mt-0.5 text-sm">{tabInfo.subtitle}</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    className="rx-btn rx-btn-ghost px-3 py-2.5 sm:px-4"
                    onClick={() => setTheme(mounted && theme === "dark" ? "light" : "dark")}
                    type="button"
                    aria-label="Toggle theme"
                  >
                    {mounted && theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                  </button>
                  <span className="rx-pill hidden sm:inline-flex py-3">{user?.email}</span>
                </div>
              </div>
            </div>
          </header>

          <main className="flex flex-1 flex-col overflow-visible px-6 py-6 lg:overflow-hidden">
            {activeTab === "me" && (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <div className="rx-card p-5">
                  <div className="flex items-center gap-2 text-lg font-semibold font-display">
                    <UserRound size={18} />
                    Profile data
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                      <div className="rx-muted text-xs">Email</div>
                      <div className="mt-1 text-sm font-semibold break-all">{user?.email ?? "N/A"}</div>
                    </div>
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                      <div className="rx-muted text-xs">Role</div>
                      <div className="mt-1 text-sm font-semibold">{user?.role ?? "N/A"}</div>
                    </div>
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                      <div className="rx-muted text-xs">Email verification</div>
                      <div className="mt-1 text-sm font-semibold flex items-center gap-2">
                        <CheckCircle2 size={15} className={user?.emailVerified ? "text-emerald-500" : "text-rose-500"} />
                        {user?.emailVerified ? "Verified" : "Unverified"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                      <div className="rx-muted text-xs">User id</div>
                      <div className="mt-1 text-sm font-semibold break-all">{user?.id ?? "N/A"}</div>
                    </div>
                  </div>
                </div>

                <div className="rx-card p-5">
                  <div className="flex items-center gap-2 text-lg font-semibold font-display">
                    <Wallet size={18} />
                    Wallet
                  </div>
                  <div className="mt-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/55 p-4">
                    <div className="rx-muted text-xs">Primary wallet_address</div>
                    <div className="mt-1 text-base font-semibold break-all">{walletAddress ?? "Not connected"}</div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {walletAddress && (
                        <button
                          type="button"
                          className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                          onClick={() => void copyWalletAddress()}
                        >
                          <Copy size={12} />
                          {copiedField === "walletAddress" ? "Copied" : "Copy address"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="rx-btn rx-btn-primary px-3 py-2 text-xs"
                        disabled={walletLinkLoading}
                        onClick={() => void linkWalletAddress()}
                      >
                        <Wallet size={14} />
                        {walletLinkLoading ? (hasWallet ? "Updating..." : "Linking...") : hasWallet ? "Change wallet" : "Link wallet"}
                      </button>
                    </div>
                    {walletLinkError && <div className="mt-2 text-xs text-rose-500">{walletLinkError}</div>}
                    {walletLinkSuccess && <div className="mt-2 text-xs text-emerald-500">{walletLinkSuccess}</div>}
                  </div>
                  <div className="rx-muted mt-3 text-sm">
                    {hasWallet
                      ? "Bookings and NFT metadata panels rely on this value to query your records."
                      : "Link a wallet first, then you can replace it from this same panel."}
                  </div>
                </div>

                <div className="rx-card p-5 xl:col-span-2">
                  <div className="flex items-center gap-2 text-lg font-semibold font-display">
                    <KeyRound size={18} />
                    Password
                  </div>
                  <div className="rx-muted mt-1 text-sm">Update your account password using your current credentials.</div>

                  <form className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3" onSubmit={updatePassword}>
                    <input
                      type="password"
                      className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                      autoComplete="current-password"
                      placeholder="Current password"
                      value={currentPassword}
                      onChange={(event) => {
                        setCurrentPassword(event.target.value);
                        if (passwordUpdateError) setPasswordUpdateError(null);
                        if (passwordUpdateSuccess) setPasswordUpdateSuccess(null);
                      }}
                    />
                    <input
                      type="password"
                      className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                      autoComplete="new-password"
                      placeholder="New password"
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        if (passwordUpdateError) setPasswordUpdateError(null);
                        if (passwordUpdateSuccess) setPasswordUpdateSuccess(null);
                      }}
                    />
                    <input
                      type="password"
                      className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                      value={confirmNewPassword}
                      onChange={(event) => {
                        setConfirmNewPassword(event.target.value);
                        if (passwordUpdateError) setPasswordUpdateError(null);
                        if (passwordUpdateSuccess) setPasswordUpdateSuccess(null);
                      }}
                    />
                    <div className="md:col-span-3">
                      <button
                        type="submit"
                        className="rx-btn rx-btn-primary px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={passwordUpdateLoading}
                      >
                        {passwordUpdateLoading ? "Updating..." : "Update password"}
                      </button>
                    </div>
                  </form>

                  {passwordUpdateError && <div className="mt-3 text-sm text-rose-500">{passwordUpdateError}</div>}
                  {passwordUpdateSuccess && <div className="mt-3 text-sm text-emerald-500">{passwordUpdateSuccess}</div>}
                  <div className="rx-muted mt-3 text-xs">
                    Password updates require both `currentPassword` and `newPassword`.
                  </div>
                </div>
              </div>
            )}

            {activeTab === "bookings" && (
              <div className="flex h-full flex-col">
                {!hasWallet && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No wallet address set</div>
                    <div className="rx-muted mt-2 text-sm">
                      Add `wallet_address` in your account to see bookings purchased for your recipient address.
                    </div>
                  </div>
                )}

                {hasWallet && bookingsLoading && (
                  <div className="rx-card p-6">
                    <div className="text-sm">Loading bookings...</div>
                  </div>
                )}

                {hasWallet && bookingsError && (
                  <div className="rx-card p-6">
                    <div className="text-sm text-rose-500">{bookingsError}</div>
                  </div>
                )}

                {hasWallet && !bookingsLoading && !bookingsError && bookings.length === 0 && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No bookings found</div>
                    <div className="rx-muted mt-2 text-sm">Bookings will appear here after completed purchases.</div>
                  </div>
                )}

                {hasWallet && !bookingsLoading && !bookingsError && bookings.length > 0 && (
                  <>
                    <div ref={listViewportRef} className="min-h-0 flex-1 overflow-hidden">
                      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        {visibleBookings.map((booking, index) => {
                          const offchainRef = String(booking.offchainRef ?? "").trim();
                          const bookingId = String(booking.bookingId ?? "").trim() || "N/A";
                          const serviceName = resolveBookingServiceName(booking, serviceTitleById);
                          const hasValidOffchainRef = isValidOffchainRef(offchainRef);
                          const isRefunded = String(booking.status ?? "").toUpperCase() === "REFUNDED";
                          const isRequesting = hasValidOffchainRef && Boolean(refundRequestLoadingByRef[offchainRef]);
                          const requestDone = hasValidOffchainRef && Boolean(refundRequestDoneByRef[offchainRef]);
                          const feedback = hasValidOffchainRef ? refundRequestFeedbackByRef[offchainRef] : undefined;
                          const disableRequest = !hasValidOffchainRef || isRefunded || isRequesting || requestDone;

                          return (
                            <article
                              data-page-card
                              key={booking._id ?? booking.offchainRef ?? `booking-${index}`}
                              className="rx-card min-h-[290px] p-5"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm rx-muted">Booking</div>
                                  <div className="text-lg font-semibold font-display break-words">
                                    {serviceName ? `${bookingId} | ${serviceName}` : bookingId}
                                  </div>
                                </div>
                                <span className={`rx-pill ${statusClass(booking.status)}`}>{booking.status ?? "UNKNOWN"}</span>
                              </div>

                              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Service type</div>
                                  <div className="mt-1 font-semibold">{serviceTypeLabel(booking.serviceType)}</div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Token ID</div>
                                  <div className="mt-1 font-semibold">
                                    {normalizeTokenId(booking.tokenId) ?? "Pending mint"}
                                  </div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Start</div>
                                  <div className="mt-1 font-semibold">{formatEpoch(booking.start)}</div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">End</div>
                                  <div className="mt-1 font-semibold">{formatEpoch(booking.end)}</div>
                                </div>
                              </div>

                              <div className="mt-4 text-xs rx-muted break-all">Recipient: {booking.recipient ?? "N/A"}</div>
                              <div className="mt-1 text-xs rx-muted break-all">OffchainRef: {offchainRef || "N/A"}</div>

                              <div className="mt-4 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  className={`rx-btn px-3 py-2 text-sm ${requestDone ? "rx-btn-ghost" : "rx-btn-primary"} disabled:cursor-not-allowed disabled:opacity-60`}
                                  disabled={disableRequest}
                                  onClick={() => void requestRefundForBooking(booking)}
                                >
                                  {isRefunded
                                    ? "Already refunded"
                                    : isRequesting
                                    ? "Requesting..."
                                    : requestDone
                                    ? "Refund requested"
                                    : "Request refund"}
                                </button>

                                {!hasValidOffchainRef && (
                                  <span className="text-xs text-rose-500">Missing valid offchainRef</span>
                                )}
                              </div>

                              {feedback && (
                                <div className={`mt-2 text-xs ${feedback.kind === "error" ? "text-rose-500" : "text-[color:var(--gold)]"}`}>
                                  {feedback.message}
                                </div>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </div>
                    {totalPages > 1 && (
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <Link
                          href={pageHref(safePage - 1)}
                          className={`rx-btn rx-btn-ghost px-3 py-2 text-sm ${safePage <= 1 ? "pointer-events-none opacity-50" : ""}`}
                          aria-disabled={safePage <= 1}
                        >
                          Prev
                        </Link>
                        {pageLinks.map((page) => (
                          <Link
                            key={`bookings-page-${page}`}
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
                  </>
                )}
              </div>
            )}

            {activeTab === "nfts" && (
              <div className="flex h-full flex-col">
                {!hasWallet && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No wallet address set</div>
                    <div className="rx-muted mt-2 text-sm">
                      Add a wallet address to fetch bookings and linked NFT metadata.
                    </div>
                  </div>
                )}

                {hasWallet && bookingsLoading && (
                  <div className="rx-card p-6">
                    <div className="text-sm">Loading wallet bookings...</div>
                  </div>
                )}

                {hasWallet && !bookingsLoading && bookingsError && (
                  <div className="rx-card p-6">
                    <div className="text-sm text-rose-500">{bookingsError}</div>
                  </div>
                )}

                {hasWallet && !bookingsLoading && !bookingsError && bookingsWithTokenIds.length === 0 && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No minted NFTs yet</div>
                    <div className="rx-muted mt-2 text-sm">
                      NFT cards appear once bookings contain a `tokenId`.
                    </div>
                  </div>
                )}

                {hasWallet && nftsLoading && bookingsWithTokenIds.length > 0 && (
                  <div className="rx-card p-6">
                    <div className="text-sm">Loading NFT metadata...</div>
                  </div>
                )}

                {hasWallet && nftsError && (
                  <div className="rx-card p-6">
                    <div className="text-sm text-rose-500">{nftsError}</div>
                  </div>
                )}

                {hasWallet && !nftsLoading && !nftsError && bookingsWithTokenIds.length > 0 && (
                  <>
                    <div ref={listViewportRef} className="min-h-0 flex-1 overflow-hidden">
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {visibleNfts.map((booking) => {
                          const tokenId = normalizeTokenId(booking.tokenId);
                          if (!tokenId) return null;
                          const metadata = nftMetadata[tokenId];
                          const nftDescription = metadata?.description ?? "Booking receipt NFT metadata.";
                          const normalizedPaymentToken = normalizeTokenAddress(booking.paymentToken);
                          const paymentTokenLabel =
                            tokenSymbolByAddress[normalizedPaymentToken] ??
                            (normalizedPaymentToken === ethers.ZeroAddress ? nativeTokenSymbol : shortAddr(booking.paymentToken));
                          const paymentTokenDecimals = tokenDecimalsByAddress[normalizedPaymentToken] ?? 18;
                          return (
                            <article data-page-card key={tokenId} className="rx-card h-full overflow-hidden text-sm flex flex-col">
                              <div
                                className="relative isolate overflow-hidden p-4"
                                style={{
                                  background: "color-mix(in srgb, var(--surface) 85%, transparent)",
                                }}
                              >
                                <Image
                                  src={fallbackNftImageSrc}
                                  alt="RealChainX NFT visual"
                                  fill
                                  className="pointer-events-none select-none object-cover opacity-70"
                                  sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                                />
                                <div
                                  className="pointer-events-none absolute inset-0"
                                  style={{
                                    background:
                                      "linear-gradient(145deg, color-mix(in srgb, var(--bg) 18%, transparent), color-mix(in srgb, var(--bg) 52%, transparent) 62%, color-mix(in srgb, var(--bg) 74%, transparent) 100%)",
                                  }}
                                />
                                <div className="relative flex items-start justify-between gap-3">
                                  <div>
                                    <div className="text-xs uppercase tracking-[0.16em] rx-muted">RealChainX NFT</div>
                                    <div className="mt-1 text-lg font-semibold font-display">#{tokenId}</div>
                                  </div>
                                  <span className={`rx-pill ${statusClass(booking.status)}`}>{booking.status ?? "UNKNOWN"}</span>
                                </div>

                                <div className="relative mt-3 flex flex-wrap gap-2">
                                  <span className="rx-pill">
                                    <CalendarClock size={14} />
                                    {formatEpoch(booking.start)} - {formatEpoch(booking.end)}
                                  </span>
                                  <span className="rx-pill">
                                    <Clock3 size={14} />
                                    Units: {booking.units ?? "N/A"}
                                  </span>
                                </div>
                              </div>

                              <div className="p-4 flex flex-1 flex-col justify-end">
                                <div className="text-sm font-semibold">{metadata?.name ?? `RealChainX Booking #${tokenId}`}</div>
                                <div className="rx-muted mt-1 text-sm" title={nftDescription}>
                                  {truncateText(nftDescription, NFT_CARD_DESCRIPTION_MAX_LENGTH)}
                                </div>

                                <div className="mt-3 flex flex-wrap gap-2">
                                  {(() => {
                                    const attributes = metadata?.attributes ?? [];
                                    const metadataServiceType = parseIntegerLike(
                                      attributes.find((attr) => normalizeTraitType(attr.trait_type) === "servicetype")?.value
                                    );
                                    const bookingServiceType = parseIntegerLike(booking.serviceType);
                                    const hideStartEndTraits = (bookingServiceType ?? metadataServiceType) === 0;

                                    return attributes
                                      .filter((attr) => {
                                        const normalizedTraitType = normalizeTraitType(attr.trait_type);
                                        if (normalizedTraitType === "provider") return false;
                                        if (normalizedTraitType === "paymenttoken") return false;
                                        if (hideStartEndTraits && (normalizedTraitType === "start" || normalizedTraitType === "end")) {
                                          return false;
                                        }
                                        return true;
                                      })
                                      .slice(0, 4)
                                      .map((attr, index) => {
                                        const normalizedTraitType = normalizeTraitType(attr.trait_type);
                                        const label = traitLabel(attr.trait_type);
                                        const rawValue = String(attr.value ?? "N/A");
                                        const value =
                                          normalizedTraitType === "servicetype"
                                            ? (() => {
                                                const parsed = parseIntegerLike(attr.value);
                                                return parsed == null ? rawValue : serviceTypeLabel(parsed);
                                              })()
                                            : normalizedTraitType === "price"
                                            ? (() => {
                                                const amount = formatTokenAmount(rawValue, paymentTokenDecimals);
                                                if (amount === "N/A") return amount;
                                                return paymentTokenLabel ? `${amount} ${paymentTokenLabel}` : amount;
                                              })()
                                            : normalizedTraitType === "start" || normalizedTraitType === "end"
                                            ? formatDateLabelFromUnix(attr.value)
                                            : rawValue;

                                        return (
                                          <span key={`${attr.trait_type ?? "attr"}-${index}`} className="rx-pill">
                                            {label}: {value}
                                          </span>
                                        );
                                      });
                                  })()}
                                </div>

                                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="rx-muted text-xs break-all">
                                    Provider: {shortAddr(booking.provider)}
                                    {" | "}
                                    Payment token: {paymentTokenLabel}
                                  </div>
                                  <Link
                                    href={`/profile/nfts/token/${encodeURIComponent(tokenId)}`}
                                    className="rx-btn rx-btn-ghost w-fit px-3 py-2 text-xs"
                                  >
                                    Open details
                                  </Link>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                    {totalPages > 1 && (
                      <div className="mt-4 flex items-center justify-center gap-2">
                        <Link
                          href={pageHref(safePage - 1)}
                          className={`rx-btn rx-btn-ghost px-3 py-2 text-sm ${safePage <= 1 ? "pointer-events-none opacity-50" : ""}`}
                          aria-disabled={safePage <= 1}
                        >
                          Prev
                        </Link>
                        {pageLinks.map((page) => (
                          <Link
                            key={`nfts-page-${page}`}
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
                  </>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
