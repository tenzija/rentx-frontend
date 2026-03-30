"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { ethers } from "ethers";
import {
  ArrowLeft,
  Check,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  ListChecks,
  MapPin,
  Moon,
  PlusSquare,
  RefreshCw,
  Sun,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatDateLabelFromUnix } from "@/lib/date-display";

type ClientTab = "my-services" | "add-services" | "booked-services" | "withdraw-funds";
type ClientSidebarIconKey = ClientTab;

type ClientSidebarIconMotion = {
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

const CLIENT_SIDEBAR_ICON_IDLE_ANIMATION = { x: 0, y: 0, rotate: 0, scale: 1 };
const CLIENT_SIDEBAR_ICON_HOVER_MOTION: Record<ClientSidebarIconKey, ClientSidebarIconMotion> = {
  "my-services": {
    animation: { y: [0, -1.5, 0], scale: [1, 1.05, 1] },
    duration: 1.05,
    repeatDelay: 0.26,
    transformOrigin: "50% 100%",
  },
  "add-services": {
    animation: { scale: [1, 1.06, 1], rotate: [0, -5, 5, 0] },
    duration: 1.15,
    repeatDelay: 0.28,
  },
  "booked-services": {
    animation: { y: [0, -1.2, 0], rotate: [0, -4, 3, 0], scale: [1, 1.03, 1] },
    duration: 1.2,
    repeatDelay: 0.3,
    transformOrigin: "50% 85%",
  },
  "withdraw-funds": {
    animation: { rotate: [0, -7, 5, 0], scale: [1, 1.05, 1] },
    duration: 1.22,
    repeatDelay: 0.3,
  },
};

function ClientSidebarAnimatedIcon({
  item,
  hoveredItem,
  className,
  children,
}: {
  item: ClientSidebarIconKey;
  hoveredItem: ClientSidebarIconKey | null;
  className?: string;
  children: React.ReactNode;
}) {
  const isHovered = hoveredItem === item;
  const motionConfig = CLIENT_SIDEBAR_ICON_HOVER_MOTION[item];

  return (
    <motion.span
      className={className}
      style={{ display: "inline-flex", transformOrigin: motionConfig.transformOrigin ?? "50% 50%" }}
      animate={isHovered ? motionConfig.animation : CLIENT_SIDEBAR_ICON_IDLE_ANIMATION}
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

type ServicePricingRow = {
  paymentToken: string;
  amountPerUnit: string;
};

type ServiceAddress = {
  street?: string | null;
  houseNumber?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  formatted?: string | null;
};

type ServiceAddressDraft = {
  street: string;
  houseNumber: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type Service = {
  _id?: string;
  serviceType?: number;
  title?: string;
  description?: string;
  providerAddress?: string;
  address?: ServiceAddress | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  coordinates?: unknown;
  geocodedAt?: string | Date | null;
  pricing?: ServicePricingRow[];
  published?: boolean;
  imageKeys?: string[];
  images?: string[];
};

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
  quoteItems?: Array<
    | {
        serviceId?: string;
        service_id?: string;
        title?: string;
      }
    | null
  >;
  recipient?: string;
  paymentToken?: string;
  start?: number;
  end?: number;
  units?: number;
  status?: string;
  tokenId?: number | string | null;
};

type AddServiceForm = {
  serviceType: number;
  title: string;
  description: string;
  providerAddress: string;
  address: ServiceAddressDraft;
  published: boolean;
  pricing: ServicePricingRow[];
};

type ServiceDraftForm = {
  serviceType: number;
  title: string;
  description: string;
  providerAddress: string;
  address: ServiceAddressDraft;
  pricing: ServicePricingRow[];
};

type DeleteServiceTarget = {
  id: string;
  title: string;
  confirmation: string;
};

type TokenBalance = {
  token: string;
  label: string;
  amount: bigint;
};

type TokenMeta = {
  label: string;
  symbol: string;
  decimals: number;
  exists: boolean;
};

type PendingServiceImage = {
  id: string;
  file: File;
  previewUrl: string;
};

const MARKETPLACE_READ_ABI = [
  "function pending(address payee,address token) view returns (uint256)",
  "function withdraw(address token)",
] as const;

const ERC20_META_ABI = [
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function decimals() view returns (uint8)",
] as const;

const MISSING_ON_CHAIN_TOKEN_LABEL = "Doesn't exist on connected chain";

const TAB_META: Record<
  ClientTab,
  { title: string; subtitle: string; path: string; icon: React.ComponentType<{ size?: number }> }
> = {
  "my-services": {
    title: "My services",
    subtitle: "Published services under your provider wallet",
    path: "/client-dashboard/my-services",
    icon: BriefcaseBusiness,
  },
  "add-services": {
    title: "Add services",
    subtitle: "List a new service with provider pricing",
    path: "/client-dashboard/add-services",
    icon: PlusSquare,
  },
  "booked-services": {
    title: "Booked services",
    subtitle: "Provider-side bookings and lifecycle updates",
    path: "/client-dashboard/booked-services",
    icon: ListChecks,
  },
  "withdraw-funds": {
    title: "Withdraw funds",
    subtitle: "Withdraw accumulated marketplace pending balances",
    path: "/client-dashboard/withdraw-funds",
    icon: CircleDollarSign,
  },
};

const STATUS_OPTIONS = ["PENDING", "CONFIRMED", "CANCELLED", "FULFILLED", "REFUNDED"] as const;
const SERVICE_TYPE_OPTIONS = [
  { value: 0, label: "Buy" },
  { value: 1, label: "Rent (Daily)" },
  { value: 2, label: "Rent (Monthly)" },
  { value: 3, label: "Flights" },
  { value: 4, label: "Activities" },
] as const;
const MAX_SERVICE_IMAGES = 5;
const SERVICE_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const SERVICE_IMAGE_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const providerBookedServiceTitleCache = new Map<string, string | null>();

function shortAddr(value?: string | null) {
  if (!value || !value.startsWith("0x") || value.length < 10) return value ?? "N/A";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function formatEpoch(value?: number) {
  return formatDateLabelFromUnix(value);
}

function serviceTypeLabel(type?: number) {
  if (type === 0) return "Buy";
  if (type === 1) return "Rent (Daily)";
  if (type === 2) return "Rent (Monthly)";
  if (type === 3) return "Flights";
  if (type === 4) return "Activities";
  return "Unknown";
}

function statusClass(status?: string) {
  const s = String(status ?? "").toUpperCase();
  if (s === "CONFIRMED" || s === "FULFILLED") return "text-emerald-500";
  if (s === "PENDING") return "text-amber-500";
  if (s === "CANCELLED" || s === "REFUNDED") return "text-rose-500";
  return "text-[color:var(--text)]";
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function isHttpImageRef(value: string) {
  return /^https?:\/\//i.test(String(value ?? "").trim());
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

function formatAmount(token: string, amount: bigint, decimals = 18, isNative = false) {
  if (amount === 0n) return "0";
  if (isNative || token === ethers.ZeroAddress) return ethers.formatEther(amount);
  return ethers.formatUnits(amount, decimals);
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

function nativeTokenLabelForChain(chainId?: bigint) {
  if (chainId === 137n || chainId === 80001n || chainId === 80002n) return "POL / Polygon";
  return "ETH / Ethereum";
}

function nativeTokenSymbolFromLabel(label: string) {
  return String(label).split("/")[0]?.trim() || "ETH";
}

function formatAmountPerUnit(amountPerUnit?: string, decimals = 18) {
  const raw = String(amountPerUnit ?? "").trim();
  if (!/^\d+$/.test(raw)) return raw || "N/A";
  try {
    return ethers.formatUnits(BigInt(raw), decimals);
  } catch {
    return raw;
  }
}

function normalizePricingRows(rows?: ServicePricingRow[]) {
  const normalized = (rows ?? []).map((row) => ({
    paymentToken: String(row.paymentToken ?? "").trim(),
    amountPerUnit: String(row.amountPerUnit ?? "").trim().replace(/[^\d]/g, ""),
  }));
  return normalized.length > 0 ? normalized : [{ paymentToken: "", amountPerUnit: "" }];
}

function createEmptyServiceAddressDraft(): ServiceAddressDraft {
  return {
    street: "",
    houseNumber: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  };
}

function toServiceAddressDraft(address?: ServiceAddress | null): ServiceAddressDraft {
  return {
    street: String(address?.street ?? "").trim(),
    houseNumber: String(address?.houseNumber ?? "").trim(),
    city: String(address?.city ?? "").trim(),
    state: String(address?.state ?? "").trim(),
    postalCode: String(address?.postalCode ?? "").trim(),
    country: String(address?.country ?? "").trim(),
  };
}

function normalizeOptionalAddressValue(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function serviceAddressLine(address?: ServiceAddress | null) {
  const street = String(address?.street ?? "").trim();
  const houseNumber = String(address?.houseNumber ?? "").trim();
  const line = [houseNumber, street].filter(Boolean).join(" ").trim();
  if (line) return line;

  const formatted = String(address?.formatted ?? "").trim();
  if (!formatted) return "";
  return formatted.split(",")[0]?.trim() ?? "";
}

function serviceAddressArea(address?: ServiceAddress | null) {
  const city = String(address?.city ?? "").trim();
  const state = String(address?.state ?? "").trim();
  const postalCode = String(address?.postalCode ?? "").trim();
  const country = String(address?.country ?? "").trim();
  const composed = [city, state, postalCode, country].filter(Boolean).join(", ");
  if (composed) return composed;

  const formatted = String(address?.formatted ?? "").trim();
  if (!formatted) return "";
  const segments = formatted
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  return segments.slice(1).join(", ");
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

function extractServiceCoordinates(service: Service) {
  const latitude = toFiniteNumber(service.latitude ?? service.lat);
  const longitude = toFiniteNumber(service.longitude ?? service.lng);
  if (isValidLatitude(latitude) && isValidLongitude(longitude)) {
    return { latitude, longitude };
  }

  if (Array.isArray(service.coordinates) && service.coordinates.length >= 2) {
    const longitudeFromArray = toFiniteNumber(service.coordinates[0]);
    const latitudeFromArray = toFiniteNumber(service.coordinates[1]);
    if (isValidLatitude(latitudeFromArray) && isValidLongitude(longitudeFromArray)) {
      return { latitude: latitudeFromArray, longitude: longitudeFromArray };
    }
  }

  return null;
}

function createPendingServiceImageId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function validateServiceMutationInput(input: ServiceDraftForm) {
  if (!Number.isFinite(input.serviceType) || input.serviceType < 0) {
    return "Service type is invalid.";
  }

  if (!ethers.isAddress(input.providerAddress.trim())) {
    return "Provider address must be a valid wallet address.";
  }

  if (!input.title.trim() || input.title.trim().length < 3) {
    return "Title must be at least 3 characters.";
  }

  if (!input.description.trim() || input.description.trim().length < 10) {
    return "Description must be at least 10 characters.";
  }

  const street = input.address.street.trim();
  if (street.length < 2) {
    return "Street must be at least 2 characters.";
  }

  const houseNumber = input.address.houseNumber.trim();
  if (houseNumber.length < 1) {
    return "House number is required.";
  }

  const optionalAddressFields: Array<{ label: string; value: string }> = [
    { label: "City", value: input.address.city },
    { label: "State", value: input.address.state },
    { label: "Postal code", value: input.address.postalCode },
    { label: "Country", value: input.address.country },
  ];
  for (const field of optionalAddressFields) {
    const next = field.value.trim();
    if (next.length > 0 && next.length < 2) {
      return `${field.label} must be at least 2 characters when provided.`;
    }
  }

  const pricing = normalizePricingRows(input.pricing);
  for (const row of pricing) {
    if (!ethers.isAddress(row.paymentToken)) {
      return "Each payment token must be a valid address.";
    }
    if (!/^\d+$/.test(row.amountPerUnit) || BigInt(row.amountPerUnit) <= 0n) {
      return "Each amount per unit must be a positive integer.";
    }
  }

  return null;
}

function toServiceMutationPayload(input: ServiceDraftForm) {
  const street = input.address.street.trim();
  const houseNumber = input.address.houseNumber.trim();
  const city = normalizeOptionalAddressValue(input.address.city);
  const state = normalizeOptionalAddressValue(input.address.state);
  const postalCode = normalizeOptionalAddressValue(input.address.postalCode);
  const country = normalizeOptionalAddressValue(input.address.country);

  return {
    serviceType: Math.floor(input.serviceType),
    title: input.title.trim(),
    description: input.description.trim(),
    providerAddress: ethers.getAddress(input.providerAddress.trim()),
    address: {
      street,
      houseNumber,
      ...(city ? { city } : {}),
      ...(state ? { state } : {}),
      ...(postalCode ? { postalCode } : {}),
      ...(country ? { country } : {}),
    },
    pricing: normalizePricingRows(input.pricing).map((row) => ({
      paymentToken: ethers.getAddress(row.paymentToken),
      amountPerUnit: row.amountPerUnit,
    })),
  };
}

export default function ClientDashboardShell({
  activeTab,
  initialAuthed,
  currentPage = 1,
}: {
  activeTab: ClientTab;
  initialAuthed: boolean;
  currentPage?: number;
}) {
  const router = useRouter();
  const { authed, user, ready } = useAuth();
  const effectiveAuthed = ready ? authed : authed || initialAuthed;
  const role = String(user?.role ?? "").toUpperCase();
  const isClient = role === "CLIENT";
  const walletAddress = user?.wallet_address ?? "";
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [mobileNavPrefLoaded, setMobileNavPrefLoaded] = React.useState(false);
  const [mobileNavTransitionsEnabled, setMobileNavTransitionsEnabled] = React.useState(false);
  const [hoveredSidebarItem, setHoveredSidebarItem] = React.useState<ClientSidebarIconKey | null>(null);

  const [services, setServices] = React.useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = React.useState(false);
  const [servicesFetched, setServicesFetched] = React.useState(false);
  const [servicesError, setServicesError] = React.useState<string | null>(null);

  const [bookings, setBookings] = React.useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = React.useState(false);
  const [bookingsFetched, setBookingsFetched] = React.useState(false);
  const [bookingsError, setBookingsError] = React.useState<string | null>(null);
  const [serviceTitleById, setServiceTitleById] = React.useState<Record<string, string>>({});
  const [statusDraft, setStatusDraft] = React.useState<Record<string, string>>({});
  const [statusBusy, setStatusBusy] = React.useState<Record<string, boolean>>({});
  const [openStatusMenuKey, setOpenStatusMenuKey] = React.useState<string | null>(null);
  const [openServiceTypeMenu, setOpenServiceTypeMenu] = React.useState(false);
  const [openEditServiceTypeMenu, setOpenEditServiceTypeMenu] = React.useState(false);

  const [withdrawLoading, setWithdrawLoading] = React.useState(false);
  const [withdrawError, setWithdrawError] = React.useState<string | null>(null);
  const [withdrawTxs, setWithdrawTxs] = React.useState<string[]>([]);
  const [pendingByToken, setPendingByToken] = React.useState<TokenBalance[]>([]);
  const [tokenMetaByAddress, setTokenMetaByAddress] = React.useState<Record<string, TokenMeta>>({});
  const [nativeTokenLabel, setNativeTokenLabel] = React.useState("ETH / Ethereum");

  const [form, setForm] = React.useState<AddServiceForm>({
    serviceType: 0,
    title: "",
    description: "",
    providerAddress: walletAddress,
    address: createEmptyServiceAddressDraft(),
    published: true,
    pricing: [{ paymentToken: "", amountPerUnit: "" }],
  });
  const [pendingImages, setPendingImages] = React.useState<PendingServiceImage[]>([]);
  const [imageError, setImageError] = React.useState<string | null>(null);
  const [submitLoading, setSubmitLoading] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = React.useState<string | null>(null);
  const [serviceActionError, setServiceActionError] = React.useState<string | null>(null);
  const [serviceActionSuccess, setServiceActionSuccess] = React.useState<string | null>(null);
  const [editingServiceId, setEditingServiceId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState<ServiceDraftForm | null>(null);
  const [editImageRefs, setEditImageRefs] = React.useState<string[]>([]);
  const [editImagePreviewByRef, setEditImagePreviewByRef] = React.useState<Record<string, string>>({});
  const [editInitialImageKeyCount, setEditInitialImageKeyCount] = React.useState(0);
  const [editHasUnresolvedImageUrls, setEditHasUnresolvedImageUrls] = React.useState(false);
  const [editPendingImages, setEditPendingImages] = React.useState<PendingServiceImage[]>([]);
  const [editImageError, setEditImageError] = React.useState<string | null>(null);
  const [saveServiceLoading, setSaveServiceLoading] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<DeleteServiceTarget | null>(null);
  const [deleteServiceLoading, setDeleteServiceLoading] = React.useState(false);
  const listViewportRef = React.useRef<HTMLDivElement | null>(null);
  const pendingImagesRef = React.useRef<PendingServiceImage[]>([]);
  const editPendingImagesRef = React.useRef<PendingServiceImage[]>([]);
  const [itemsPerPage, setItemsPerPage] = React.useState(1);
  const prevItemsPerPageRef = React.useRef(1);
  const pendingSidebarLayoutRemapRef = React.useRef(false);
  const [bookingsGridCols, setBookingsGridCols] = React.useState(1);

  const marketplaceAddress = process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ?? "";
  const expectedChainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID ?? "0");
  const withdrawCoverageTokens = React.useMemo(
    () =>
      Array.from(
        new Set(
          bookings
            .map((booking) => normalizeTokenAddress(booking.paymentToken))
            .filter((token) => ethers.isAddress(token))
            .map((token) => ethers.getAddress(token))
        )
      ),
    [bookings]
  );

  const resolveTokenMetaMap = React.useCallback(
    async (tokens: Iterable<string>, provider: ethers.Provider, chainId?: bigint): Promise<Record<string, TokenMeta>> => {
      const nextMeta: Record<string, TokenMeta> = {};
      const nativeLabel = nativeTokenLabelForChain(chainId);

      await Promise.all(
        Array.from(new Set(Array.from(tokens).map((token) => normalizeTokenAddress(token)))).map(async (token) => {
          if (!token) return;

          if (token === ethers.ZeroAddress) {
            nextMeta[token] = {
              label: nativeLabel,
              symbol: nativeTokenSymbolFromLabel(nativeLabel),
              decimals: 18,
              exists: true,
            };
            return;
          }

          if (!ethers.isAddress(token)) {
            nextMeta[token] = {
              label: MISSING_ON_CHAIN_TOKEN_LABEL,
              symbol: shortAddr(token),
              decimals: 18,
              exists: false,
            };
            return;
          }

          try {
            const contract = new ethers.Contract(token, ERC20_META_ABI, provider);
            const [symbolRaw, nameRaw, decimalsRaw] = await Promise.all([
              contract.symbol(),
              contract.name(),
              contract.decimals(),
            ]);

            const symbol = String(symbolRaw ?? "").trim();
            const name = String(nameRaw ?? "").trim();
            const decimals = Number(decimalsRaw);
            const tokenLabel = symbol && name ? `${symbol} / ${name}` : symbol || name || shortAddr(token);

            nextMeta[token] = {
              label: tokenLabel,
              symbol: symbol || shortAddr(token),
              decimals: Number.isFinite(decimals) ? decimals : 18,
              exists: true,
            };
          } catch {
            nextMeta[token] = {
              label: MISSING_ON_CHAIN_TOKEN_LABEL,
              symbol: shortAddr(token),
              decimals: 18,
              exists: false,
            };
          }
        })
      );

      return nextMeta;
    },
    []
  );

  React.useEffect(() => {
    pendingImagesRef.current = pendingImages;
  }, [pendingImages]);
  React.useEffect(() => {
    editPendingImagesRef.current = editPendingImages;
  }, [editPendingImages]);

  React.useEffect(() => {
    return () => {
      for (const image of pendingImagesRef.current) {
        URL.revokeObjectURL(image.previewUrl);
      }
      for (const image of editPendingImagesRef.current) {
        URL.revokeObjectURL(image.previewUrl);
      }
    };
  }, []);

  React.useEffect(() => setMounted(true), []);
  React.useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("client-dashboard-mobile-nav-open");
    setMobileNavOpen(saved === null ? true : saved === "1");
    setMobileNavPrefLoaded(true);
  }, []);
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!mobileNavPrefLoaded) return;
    window.localStorage.setItem("client-dashboard-mobile-nav-open", mobileNavOpen ? "1" : "0");
  }, [mobileNavOpen, mobileNavPrefLoaded]);
  React.useEffect(() => {
    if (!mobileNavPrefLoaded) return;
    const raf = window.requestAnimationFrame(() => setMobileNavTransitionsEnabled(true));
    return () => window.cancelAnimationFrame(raf);
  }, [mobileNavPrefLoaded]);

  React.useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-status-menu-root='true']")) return;
      if (target?.closest("[data-service-type-menu-root='true']")) return;
      if (target?.closest("[data-edit-service-type-menu-root='true']")) return;
      setOpenStatusMenuKey(null);
      setOpenServiceTypeMenu(false);
      setOpenEditServiceTypeMenu(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenStatusMenuKey(null);
        setOpenServiceTypeMenu(false);
        setOpenEditServiceTypeMenu(false);
        setEditingServiceId(null);
        setEditDraft(null);
        setDeleteTarget(null);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  React.useEffect(() => {
    if (walletAddress) {
      setForm((prev) => ({ ...prev, providerAddress: walletAddress }));
    }
  }, [walletAddress]);

  const myServices = React.useMemo(() => {
    const provider = walletAddress.toLowerCase();
    return services.filter((service) => String(service.providerAddress ?? "").toLowerCase() === provider);
  }, [services, walletAddress]);
  const editingService = React.useMemo(() => {
    if (!editingServiceId) return null;
    return myServices.find((service) => service._id === editingServiceId) ?? null;
  }, [editingServiceId, myServices]);

  React.useEffect(() => {
    if (!editingServiceId) return;
    if (myServices.some((service) => service._id === editingServiceId)) return;
    setEditImageRefs([]);
    setEditImagePreviewByRef({});
    setEditPendingImages((prev) => {
      for (const image of prev) {
        URL.revokeObjectURL(image.previewUrl);
      }
      return [];
    });
    setEditInitialImageKeyCount(0);
    setEditHasUnresolvedImageUrls(false);
    setEditImageError(null);
    setEditingServiceId(null);
    setEditDraft(null);
    setSaveServiceLoading(false);
  }, [editingServiceId, myServices]);

  React.useEffect(() => {
    if (!deleteTarget) return;
    if (myServices.some((service) => service._id === deleteTarget.id)) return;
    setDeleteTarget(null);
    setDeleteServiceLoading(false);
  }, [deleteTarget, myServices]);

  React.useEffect(() => {
    if (activeTab === "my-services") return;
    setEditImageRefs([]);
    setEditPendingImages((prev) => {
      for (const image of prev) {
        URL.revokeObjectURL(image.previewUrl);
      }
      return [];
    });
    setEditImageError(null);
    setEditingServiceId(null);
    setEditDraft(null);
    setDeleteTarget(null);
    setServiceActionError(null);
    setServiceActionSuccess(null);
    setSaveServiceLoading(false);
    setDeleteServiceLoading(false);
    setOpenEditServiceTypeMenu(false);
  }, [activeTab]);

  React.useEffect(() => {
    if (!serviceActionSuccess) return;
    const timeoutId = window.setTimeout(() => setServiceActionSuccess(null), 3200);
    return () => window.clearTimeout(timeoutId);
  }, [serviceActionSuccess]);

  const normalizedPage = Number.isFinite(currentPage) && currentPage > 0 ? Math.floor(currentPage) : 1;
  const isMyServicesTab = activeTab === "my-services";
  const isBookedServicesTab = activeTab === "booked-services";
  const paginatedItems = isMyServicesTab ? myServices : isBookedServicesTab ? bookings : [];
  const totalPages = React.useMemo(() => {
    return Math.max(1, Math.ceil(paginatedItems.length / Math.max(1, itemsPerPage)));
  }, [itemsPerPage, paginatedItems.length]);
  const safePage = Math.min(normalizedPage, totalPages);
  const canNormalizePage =
    (isMyServicesTab && servicesFetched) || (isBookedServicesTab && bookingsFetched);

  React.useEffect(() => {
    if (!isMyServicesTab && !isBookedServicesTab) return;
    if (!canNormalizePage) return;
    if (normalizedPage === safePage) return;

    const base = isMyServicesTab ? "/client-dashboard/my-services" : "/client-dashboard/booked-services";
    router.replace(safePage <= 1 ? base : `${base}/${safePage}`);
  }, [bookingsFetched, canNormalizePage, isBookedServicesTab, isMyServicesTab, normalizedPage, router, safePage, servicesFetched]);

  React.useEffect(() => {
    if (!isMyServicesTab && !isBookedServicesTab) return;

    function recalculateItemsPerPage() {
      const viewport = listViewportRef.current;
      if (!viewport) return;
      const sampleCard = viewport.querySelector<HTMLElement>("[data-page-card]");
      const viewportHeight = viewport.clientHeight;
      const sampleCardHeight = sampleCard?.getBoundingClientRect().height ?? (isMyServicesTab ? 330 : 265);
      const gap = isMyServicesTab ? 20 : 16;
      const width = window.innerWidth;
      const columns = isMyServicesTab ? (width >= 1280 ? 3 : width >= 768 ? 2 : 1) : width >= 1280 ? 2 : 1;
      const rowHeight = sampleCardHeight + gap;
      const rows = Math.max(1, Math.floor((viewportHeight + gap) / rowHeight));
      const minimumItems = (isMyServicesTab || isBookedServicesTab) && width < 1280 && !mobileNavOpen ? 2 : 1;

      if (isBookedServicesTab) {
        setBookingsGridCols(columns);
      }
      setItemsPerPage(Math.max(minimumItems, rows * columns));
    }

    recalculateItemsPerPage();
    window.addEventListener("resize", recalculateItemsPerPage);
    return () => window.removeEventListener("resize", recalculateItemsPerPage);
  }, [bookings.length, isBookedServicesTab, isMyServicesTab, mobileNavOpen, myServices.length, safePage]);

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

    if (!canNormalizePage) return;
    if (!isMyServicesTab && !isBookedServicesTab) return;

    const firstVisibleIndex = (normalizedPage - 1) * prevItemsPerPage;
    const remappedPage = Math.floor(firstVisibleIndex / nextItemsPerPage) + 1;
    if (remappedPage === normalizedPage) return;

    const base = isMyServicesTab ? "/client-dashboard/my-services" : "/client-dashboard/booked-services";
    router.replace(remappedPage <= 1 ? base : `${base}/${remappedPage}`);
  }, [
    canNormalizePage,
    isBookedServicesTab,
    isMyServicesTab,
    itemsPerPage,
    normalizedPage,
    router,
  ]);

  const pageStart = (safePage - 1) * Math.max(1, itemsPerPage);
  const pageEnd = pageStart + Math.max(1, itemsPerPage);
  const visibleMyServices = React.useMemo(() => myServices.slice(pageStart, pageEnd), [myServices, pageEnd, pageStart]);
  const visibleBookings = React.useMemo(() => bookings.slice(pageStart, pageEnd), [bookings, pageEnd, pageStart]);

  function pageHref(page: number) {
    const target = Math.max(1, page);
    if (activeTab === "my-services") {
      return target <= 1 ? "/client-dashboard/my-services" : `/client-dashboard/my-services/${target}`;
    }
    if (activeTab === "booked-services") {
      return target <= 1 ? "/client-dashboard/booked-services" : `/client-dashboard/booked-services/${target}`;
    }
    return TAB_META[activeTab].path;
  }

  const pageLinks = React.useMemo(() => {
    if (totalPages <= 1) return [1];
    const pages = new Set<number>([1, totalPages, safePage - 1, safePage, safePage + 1]);
    return Array.from(pages)
      .filter((page) => page >= 1 && page <= totalPages)
      .sort((a, b) => a - b);
  }, [safePage, totalPages]);

  const loadServices = React.useCallback(async () => {
    if (!ready || !authed || !isClient) return;

    setServicesFetched(false);
    setServicesLoading(true);
    setServicesError(null);
    try {
      const res = await fetch("/api/services/me", { cache: "no-store", credentials: "same-origin" });
      const data = (await res.json().catch(() => ({}))) as { error?: string; items?: Service[] };
      if (!res.ok) throw new Error(String(data.error ?? "Failed to load services"));
      setServices(Array.isArray(data.items) ? data.items : []);
    } catch (error: unknown) {
      setServicesError(getErrorMessage(error, "Failed to load services"));
      setServices([]);
    } finally {
      setServicesLoading(false);
      setServicesFetched(true);
    }
  }, [authed, isClient, ready]);

  const loadBookings = React.useCallback(async () => {
    if (!ready || !authed || !isClient || !ethers.isAddress(walletAddress)) return;

    setBookingsFetched(false);
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const res = await fetch(`/api/quotes/bookings/bought/provider/${walletAddress}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { error?: string; bookings?: Booking[] };
      if (!res.ok) throw new Error(String(data.error ?? "Failed to load provider bookings"));
      const list = Array.isArray(data.bookings) ? data.bookings : [];
      setBookings(list);
      const defaults: Record<string, string> = {};
      for (const booking of list) {
        if (booking.offchainRef) defaults[booking.offchainRef] = String(booking.status ?? "PENDING").toUpperCase();
      }
      setStatusDraft(defaults);
    } catch (error: unknown) {
      setBookingsError(getErrorMessage(error, "Failed to load provider bookings"));
      setBookings([]);
    } finally {
      setBookingsLoading(false);
      setBookingsFetched(true);
    }
  }, [authed, isClient, ready, walletAddress]);

  React.useEffect(() => {
    if (activeTab !== "booked-services") return;

    if (bookings.length === 0) {
      setServiceTitleById((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      return;
    }

    const linkedTitlesFromCache: Record<string, string> = {};
    const pendingServiceIds = new Set<string>();

    for (const booking of bookings) {
      const resolvedTitle = resolveBookingServiceName(booking);
      if (resolvedTitle) continue;

      const serviceId = resolveBookingServiceId(booking);
      if (!serviceId) continue;

      const cachedTitle = providerBookedServiceTitleCache.get(serviceId);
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
            const data = (await res.json().catch(() => ({}))) as {
              service?: unknown;
              data?: unknown;
              services?: unknown;
            } & Record<string, unknown>;
            if (!res.ok) throw new Error("Failed to load linked service");

            const servicePayload =
              asRecord(data.service) ??
              asRecord(data.data) ??
              firstRecordFrom(data.services) ??
              asRecord(data);
            const title = firstNonEmptyString(servicePayload?.title, servicePayload?.name);
            providerBookedServiceTitleCache.set(serviceId, title);
            return { serviceId, title };
          } catch {
            providerBookedServiceTitleCache.set(serviceId, null);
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
  }, [activeTab, bookings]);

  React.useEffect(() => {
    if (activeTab === "my-services") {
      void loadServices();
    }
  }, [activeTab, loadServices]);

  React.useEffect(() => {
    if (activeTab !== "my-services" || myServices.length === 0) return;

    let cancelled = false;

    async function hydrateTokenMeta() {
      const tokenSet = new Set<string>();
      for (const service of myServices) {
        for (const price of service.pricing ?? []) {
          const token = normalizeTokenAddress(price.paymentToken);
          if (!token) continue;
          tokenSet.add(token);
        }
      }

      const ethereum = getInjectedEip1193Provider();
      if (!ethereum) {
        return;
      }

      const provider = new ethers.BrowserProvider(ethereum);
      const network = await provider.getNetwork();
      const chainNativeLabel = nativeTokenLabelForChain(network.chainId);
      const nextMeta = await resolveTokenMetaMap(tokenSet, provider, network.chainId);

      if (!cancelled) {
        setNativeTokenLabel(chainNativeLabel);
        setTokenMetaByAddress((prev) => ({ ...prev, ...nextMeta }));
      }
    }

    void hydrateTokenMeta();
    return () => {
      cancelled = true;
    };
  }, [activeTab, myServices, resolveTokenMetaMap]);

  React.useEffect(() => {
    if (activeTab !== "withdraw-funds" || withdrawCoverageTokens.length === 0) return;

    let cancelled = false;

    async function hydrateWithdrawTokenMeta() {
      const ethereum = getInjectedEip1193Provider();
      if (!ethereum) return;

      const provider = new ethers.BrowserProvider(ethereum);
      const network = await provider.getNetwork();
      const chainNativeLabel = nativeTokenLabelForChain(network.chainId);
      const nextMeta = await resolveTokenMetaMap(withdrawCoverageTokens, provider, network.chainId);

      if (!cancelled) {
        setNativeTokenLabel(chainNativeLabel);
        setTokenMetaByAddress((prev) => ({ ...prev, ...nextMeta }));
      }
    }

    void hydrateWithdrawTokenMeta();
    return () => {
      cancelled = true;
    };
  }, [activeTab, resolveTokenMetaMap, withdrawCoverageTokens]);

  React.useEffect(() => {
    if (activeTab === "booked-services" || activeTab === "withdraw-funds") {
      void loadBookings();
    }
  }, [activeTab, loadBookings]);

  async function updateBookingStatus(booking: Booking) {
    const offchainRef = String(booking.offchainRef ?? "");
    if (!offchainRef) return;

    const nextStatus = String(statusDraft[offchainRef] ?? booking.status ?? "PENDING").toUpperCase();
    if (!STATUS_OPTIONS.includes(nextStatus as (typeof STATUS_OPTIONS)[number])) {
      setBookingsError("Invalid status selected.");
      return;
    }

    setStatusBusy((prev) => ({ ...prev, [offchainRef]: true }));
    setBookingsError(null);
    try {
      const body: { status: string; tokenId?: number } = { status: nextStatus };
      if (typeof booking.tokenId === "number" && booking.tokenId > 0) {
        body.tokenId = booking.tokenId;
      }

      const res = await fetch(`/api/quotes/offchain/${offchainRef}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(String(data.error ?? "Status update failed"));

      setBookings((prev) =>
        prev.map((row) => (row.offchainRef === offchainRef ? { ...row, status: nextStatus, tokenId: body.tokenId ?? row.tokenId } : row))
      );
    } catch (error: unknown) {
      setBookingsError(getErrorMessage(error, "Status update failed"));
    } finally {
      setStatusBusy((prev) => ({ ...prev, [offchainRef]: false }));
    }
  }

  function toServiceDraftForm(service: Service): ServiceDraftForm {
    const serviceType = Number(service.serviceType);
    return {
      serviceType: Number.isFinite(serviceType) && serviceType >= 0 ? serviceType : 0,
      title: String(service.title ?? ""),
      description: String(service.description ?? ""),
      providerAddress: String(service.providerAddress ?? walletAddress).trim(),
      address: toServiceAddressDraft(service.address),
      pricing: normalizePricingRows(service.pricing),
    };
  }

  function toServiceEditImageRefs(service: Service): string[] {
    const imageKeys = Array.isArray(service.imageKeys) ? service.imageKeys : [];
    const imageRefs = Array.isArray(service.images) ? service.images : [];
    const hasImageKeys = imageKeys.length > 0;
    const refs = hasImageKeys ? imageKeys : imageRefs;

    const seen = new Set<string>();
    const normalized: string[] = [];
    for (const value of refs) {
      const ref = String(value ?? "").trim();
      if (!ref || seen.has(ref)) continue;
      if (!hasImageKeys && isHttpImageRef(ref)) continue;
      seen.add(ref);
      normalized.push(ref);
      if (normalized.length >= MAX_SERVICE_IMAGES) break;
    }
    return normalized;
  }

  function toServiceEditImagePreviewByRef(service: Service, refs: string[]) {
    const previewByRef: Record<string, string> = {};
    if (refs.length === 0) return previewByRef;

    const imageUrls = Array.isArray(service.images)
      ? service.images.map((value) => String(value ?? "").trim()).filter((value) => isHttpImageRef(value))
      : [];

    const imageKeys = Array.isArray(service.imageKeys)
      ? service.imageKeys.map((value) => String(value ?? "").trim()).filter(Boolean)
      : [];

    for (let index = 0; index < Math.min(imageKeys.length, imageUrls.length); index += 1) {
      const key = imageKeys[index];
      const url = imageUrls[index];
      if (key && url && !previewByRef[key]) {
        previewByRef[key] = url;
      }
    }

    for (const ref of refs) {
      if (previewByRef[ref]) continue;
      if (isHttpImageRef(ref)) {
        previewByRef[ref] = ref;
        continue;
      }
      const matched = imageUrls.find((url) => url.includes(ref) || url.includes(encodeURIComponent(ref)));
      if (matched) {
        previewByRef[ref] = matched;
      }
    }

    return previewByRef;
  }

  function hasServiceImageUrlsWithoutKeys(service: Service) {
    const hasImageKeys = Array.isArray(service.imageKeys) && service.imageKeys.some((value) => String(value ?? "").trim().length > 0);
    if (hasImageKeys || !Array.isArray(service.images)) return false;
    return service.images.some((value) => isHttpImageRef(String(value ?? "").trim()));
  }

  function clearEditPendingImages() {
    setEditPendingImages((prev) => {
      for (const image of prev) {
        URL.revokeObjectURL(image.previewUrl);
      }
      return [];
    });
  }

  function resetEditImageDraft() {
    setEditImageRefs([]);
    setEditImagePreviewByRef({});
    setEditInitialImageKeyCount(0);
    setEditHasUnresolvedImageUrls(false);
    clearEditPendingImages();
    setEditImageError(null);
  }

  function removeEditExistingImage(index: number) {
    setEditImageRefs((prev) => prev.filter((_, i) => i !== index));
    setEditImageError(null);
  }

  function removeEditPendingImage(imageId: string) {
    setEditPendingImages((prev) => {
      const next = prev.filter((image) => image.id !== imageId);
      if (next.length !== prev.length) {
        const removed = prev.find((image) => image.id === imageId);
        if (removed) URL.revokeObjectURL(removed.previewUrl);
      }
      return next;
    });
    setEditImageError(null);
  }

  function handleEditImageInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (selectedFiles.length === 0) return;
    if (editHasUnresolvedImageUrls) {
      setEditImageError("Existing service images are view-only in this editor. Save text/pricing changes without modifying images.");
      return;
    }

    setServiceActionError(null);
    setServiceActionSuccess(null);
    setEditImageError(null);

    const existingSignatures = new Set(
      editPendingImages.map((image) => `${image.file.name}-${image.file.size}-${image.file.lastModified}`)
    );
    const totalCurrentImages = editImageRefs.length + editPendingImages.length;
    const freeSlots = Math.max(0, MAX_SERVICE_IMAGES - totalCurrentImages);

    let hasUnsupportedType = false;
    const dedupedAccepted: File[] = [];
    const localSignatures = new Set<string>();
    for (const file of selectedFiles) {
      if (!SERVICE_IMAGE_CONTENT_TYPES.has(file.type)) {
        hasUnsupportedType = true;
        continue;
      }
      const signature = `${file.name}-${file.size}-${file.lastModified}`;
      if (existingSignatures.has(signature) || localSignatures.has(signature)) {
        continue;
      }
      localSignatures.add(signature);
      dedupedAccepted.push(file);
    }

    const filesToAdd = dedupedAccepted.slice(0, freeSlots);
    if (filesToAdd.length > 0) {
      setEditPendingImages((prev) => [
        ...prev,
        ...filesToAdd.map((file) => ({
          id: createPendingServiceImageId(),
          file,
          previewUrl: URL.createObjectURL(file),
        })),
      ]);
    }

    if (dedupedAccepted.length > freeSlots || freeSlots === 0) {
      setEditImageError(`You can upload up to ${MAX_SERVICE_IMAGES} images per service.`);
      return;
    }
    if (hasUnsupportedType) {
      setEditImageError("Only JPG, PNG, and WEBP images are allowed.");
    }
  }

  function startEditingService(service: Service) {
    const serviceId = String(service._id ?? "").trim();
    if (!serviceId) {
      setServiceActionError("Missing service id. Refresh and try again.");
      return;
    }

    setServiceActionError(null);
    setServiceActionSuccess(null);
    setDeleteTarget(null);
    setDeleteServiceLoading(false);
    setOpenEditServiceTypeMenu(false);
    clearEditPendingImages();
    setEditImageError(null);
    const initialImageRefs = toServiceEditImageRefs(service);
    setEditImageRefs(initialImageRefs);
    setEditImagePreviewByRef(toServiceEditImagePreviewByRef(service, initialImageRefs));
    setEditInitialImageKeyCount(initialImageRefs.length);
    setEditHasUnresolvedImageUrls(initialImageRefs.length === 0 && hasServiceImageUrlsWithoutKeys(service));
    setEditingServiceId(serviceId);
    setEditDraft(toServiceDraftForm(service));
  }

  function cancelEditingService() {
    resetEditImageDraft();
    setEditingServiceId(null);
    setEditDraft(null);
    setSaveServiceLoading(false);
    setOpenEditServiceTypeMenu(false);
  }

  async function saveEditedService() {
    const serviceId = String(editingServiceId ?? "").trim();
    if (!serviceId || !editDraft) return;

    setEditImageError(null);
    const validationError = validateServiceMutationInput(editDraft);
    if (validationError) {
      setServiceActionError(validationError);
      return;
    }
    if (editImageRefs.length + editPendingImages.length > MAX_SERVICE_IMAGES) {
      setEditImageError(`You can upload up to ${MAX_SERVICE_IMAGES} images per service.`);
      return;
    }
    if (editHasUnresolvedImageUrls && editPendingImages.length > 0) {
      setEditImageError("Existing service images are view-only in this editor. Save without adding images.");
      return;
    }

    setSaveServiceLoading(true);
    setServiceActionError(null);
    setServiceActionSuccess(null);
    try {
      const uploadedImageKeys = editPendingImages.length > 0 ? await uploadServiceImages(editPendingImages) : [];
      const nextImageRefs = [...editImageRefs, ...uploadedImageKeys].slice(0, MAX_SERVICE_IMAGES);
      const shouldSendImageKeys = editInitialImageKeyCount > 0 || nextImageRefs.length > 0;
      const payload = {
        ...toServiceMutationPayload(editDraft),
        ...(shouldSendImageKeys ? { imageKeys: nextImageRefs } : {}),
      };
      const res = await fetch(`/api/services/${encodeURIComponent(serviceId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as Service & { error?: string };
      if (!res.ok) throw new Error(String(data.error ?? "Failed to update service"));

      setServices((prev) =>
        prev.map((service) =>
          service._id === serviceId
            ? {
                ...service,
                ...payload,
                ...(typeof data === "object" && data ? data : {}),
              }
            : service
        )
      );
      setServiceActionSuccess(`Service "${payload.title}" updated.`);
      resetEditImageDraft();
      setEditingServiceId(null);
      setEditDraft(null);
      setOpenEditServiceTypeMenu(false);
    } catch (error: unknown) {
      setServiceActionError(getErrorMessage(error, "Failed to update service"));
    } finally {
      setSaveServiceLoading(false);
    }
  }

  function openDeleteServicePrompt(service: Service) {
    const serviceId = String(service._id ?? "").trim();
    if (!serviceId) {
      setServiceActionError("Missing service id. Refresh and try again.");
      return;
    }

    const title = String(service.title ?? "").trim() || "Untitled";
    setServiceActionError(null);
    setServiceActionSuccess(null);
    resetEditImageDraft();
    setEditingServiceId(null);
    setEditDraft(null);
    setDeleteTarget({ id: serviceId, title, confirmation: "" });
  }

  function closeDeleteServicePrompt() {
    setDeleteTarget(null);
    setDeleteServiceLoading(false);
  }

  async function confirmDeleteService() {
    if (!deleteTarget) return;
    if (deleteTarget.confirmation !== deleteTarget.title) {
      setServiceActionError("Type the service title exactly to confirm deletion.");
      return;
    }

    setDeleteServiceLoading(true);
    setServiceActionError(null);
    setServiceActionSuccess(null);
    try {
      const res = await fetch(`/api/services/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      let errorMessage = "Failed to delete service";
      if (res.status !== 204) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        errorMessage = String(data.error ?? errorMessage);
      }

      if (!res.ok) throw new Error(errorMessage);

      setServices((prev) => prev.filter((service) => service._id !== deleteTarget.id));
      setServiceActionSuccess(`Service "${deleteTarget.title}" deleted.`);
      setDeleteTarget(null);
    } catch (error: unknown) {
      setServiceActionError(getErrorMessage(error, "Failed to delete service"));
    } finally {
      setDeleteServiceLoading(false);
    }
  }

  function clearPendingImages() {
    setPendingImages((prev) => {
      for (const image of prev) {
        URL.revokeObjectURL(image.previewUrl);
      }
      return [];
    });
  }

  function removePendingImage(imageId: string) {
    setPendingImages((prev) => {
      const next = prev.filter((image) => image.id !== imageId);
      if (next.length !== prev.length) {
        const removed = prev.find((image) => image.id === imageId);
        if (removed) URL.revokeObjectURL(removed.previewUrl);
      }
      return next;
    });
    setImageError(null);
  }

  function handleImageInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (selectedFiles.length === 0) return;

    setSubmitError(null);
    setSubmitSuccess(null);
    setImageError(null);

    const existingSignatures = new Set(
      pendingImages.map((image) => `${image.file.name}-${image.file.size}-${image.file.lastModified}`)
    );
    const freeSlots = Math.max(0, MAX_SERVICE_IMAGES - pendingImages.length);

    let hasUnsupportedType = false;
    const dedupedAccepted: File[] = [];
    const localSignatures = new Set<string>();
    for (const file of selectedFiles) {
      if (!SERVICE_IMAGE_CONTENT_TYPES.has(file.type)) {
        hasUnsupportedType = true;
        continue;
      }
      const signature = `${file.name}-${file.size}-${file.lastModified}`;
      if (existingSignatures.has(signature) || localSignatures.has(signature)) {
        continue;
      }
      localSignatures.add(signature);
      dedupedAccepted.push(file);
    }

    const filesToAdd = dedupedAccepted.slice(0, freeSlots);
    if (filesToAdd.length > 0) {
      setPendingImages((prev) => [
        ...prev,
        ...filesToAdd.map((file) => ({
          id: createPendingServiceImageId(),
          file,
          previewUrl: URL.createObjectURL(file),
        })),
      ]);
    }

    if (dedupedAccepted.length > freeSlots || freeSlots === 0) {
      setImageError(`You can upload up to ${MAX_SERVICE_IMAGES} images per service.`);
      return;
    }
    if (hasUnsupportedType) {
      setImageError("Only JPG, PNG, and WEBP images are allowed.");
    }
  }

  async function uploadServiceImages(imagesToUpload: PendingServiceImage[]) {
    const keys: string[] = [];

    for (const image of imagesToUpload) {
      const formData = new FormData();
      formData.set("file", image.file, image.file.name);

      const uploadRes = await fetch("/api/services/uploads/upload", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });
      const uploadData = (await uploadRes.json().catch(() => ({}))) as {
        key?: string;
        error?: string;
      };

      if (!uploadRes.ok) {
        throw new Error(String(uploadData.error ?? `Image upload failed for "${image.file.name}"`));
      }

      const key = String(uploadData.key ?? "").trim();
      if (!key) {
        throw new Error(`Upload key is missing for "${image.file.name}"`);
      }
      keys.push(key);
    }

    return keys;
  }

  function resetAddServiceForm() {
    clearPendingImages();
    setImageError(null);
    setForm({
      serviceType: 0,
      title: "",
      description: "",
      providerAddress: walletAddress,
      address: createEmptyServiceAddressDraft(),
      published: true,
      pricing: [{ paymentToken: "", amountPerUnit: "" }],
    });
  }

  async function submitService() {
    setSubmitError(null);
    setSubmitSuccess(null);
    setServiceActionError(null);
    setServiceActionSuccess(null);
    setImageError(null);

    const input: ServiceDraftForm = {
      serviceType: form.serviceType,
      title: form.title,
      description: form.description,
      providerAddress: form.providerAddress,
      address: form.address,
      pricing: form.pricing,
    };
    const validationError = validateServiceMutationInput(input);
    if (validationError) {
      setSubmitError(validationError);
      return;
    }
    if (pendingImages.length > MAX_SERVICE_IMAGES) {
      setImageError(`You can upload up to ${MAX_SERVICE_IMAGES} images per service.`);
      return;
    }

    setSubmitLoading(true);
    try {
      const imageKeys = pendingImages.length > 0 ? await uploadServiceImages(pendingImages) : [];
      const payload = {
        ...toServiceMutationPayload(input),
        published: form.published,
        ...(imageKeys.length > 0 ? { imageKeys } : {}),
      };

      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; _id?: string };
      if (!res.ok) throw new Error(String(data.error ?? "Failed to create service"));

      setSubmitSuccess(`Service created${data._id ? ` (#${data._id})` : ""}.`);
      resetAddServiceForm();
      await loadServices();
    } catch (error: unknown) {
      setSubmitError(getErrorMessage(error, "Failed to create service"));
    } finally {
      setSubmitLoading(false);
    }
  }

  const getConnectedSigner = React.useCallback(async () => {
    const ethereum = getInjectedEip1193Provider();
    if (!ethereum) {
      throw new Error("No wallet found. Install an EIP-1193 wallet.");
    }

    const browser = new ethers.BrowserProvider(ethereum);
    await browser.send("eth_requestAccounts", []);
    const signer = await browser.getSigner();
    const signerAddress = await signer.getAddress();

    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      throw new Error("Profile wallet address is missing.");
    }
    if (signerAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      throw new Error(`Connected wallet ${shortAddr(signerAddress)} does not match profile wallet ${shortAddr(walletAddress)}.`);
    }

    const network = await browser.getNetwork();
    if (expectedChainId !== 0n && network.chainId !== expectedChainId) {
      throw new Error(`Wrong network. Expected chainId=${expectedChainId}, got=${network.chainId}.`);
    }

    setNativeTokenLabel(nativeTokenLabelForChain(network.chainId));
    return { browser, signer, network };
  }, [expectedChainId, walletAddress]);

  const refreshPendingBalances = React.useCallback(async () => {
    if (!marketplaceAddress || !ethers.isAddress(marketplaceAddress)) {
      setWithdrawError("Missing NEXT_PUBLIC_MARKETPLACE_ADDRESS.");
      return;
    }
    if (!walletAddress || !ethers.isAddress(walletAddress)) {
      setWithdrawError("Profile wallet address is missing or invalid.");
      return;
    }

    setWithdrawLoading(true);
    setWithdrawError(null);
    try {
      const { browser, network } = await getConnectedSigner();
      const contract = new ethers.Contract(marketplaceAddress, MARKETPLACE_READ_ABI, browser);

      const tokenSet = new Set<string>([ethers.ZeroAddress]);
      for (const booking of bookings) {
        const token = String(booking.paymentToken ?? "");
        if (ethers.isAddress(token)) tokenSet.add(ethers.getAddress(token));
      }

      const tokens = Array.from(tokenSet);
      const metaByToken = await resolveTokenMetaMap(tokens, browser, network.chainId);
      setTokenMetaByAddress((prev) => ({ ...prev, ...metaByToken }));

      const next: TokenBalance[] = [];
      for (const token of tokens) {
        const amount = (await contract.pending(walletAddress, token)) as bigint;
        const label = metaByToken[token]?.label ?? shortAddr(token);
        next.push({ token, label, amount });
      }

      next.sort((a, b) => {
        if (a.amount === b.amount) return a.token.localeCompare(b.token);
        return a.amount > b.amount ? -1 : 1;
      });
      setPendingByToken(next);
    } catch (error: unknown) {
      setWithdrawError(getErrorMessage(error, "Failed to load pending balances"));
      setPendingByToken([]);
    } finally {
      setWithdrawLoading(false);
    }
  }, [bookings, getConnectedSigner, marketplaceAddress, resolveTokenMetaMap, walletAddress]);

  React.useEffect(() => {
    if (activeTab === "withdraw-funds" && bookings.length > 0) {
      void refreshPendingBalances();
    }
  }, [activeTab, bookings.length, refreshPendingBalances]);

  const withdrawToken = React.useCallback(async (token: string) => {
    if (!marketplaceAddress || !ethers.isAddress(marketplaceAddress)) {
      setWithdrawError("Missing NEXT_PUBLIC_MARKETPLACE_ADDRESS.");
      return;
    }

    const normalizedToken = normalizeTokenAddress(token);
    if (!ethers.isAddress(normalizedToken)) {
      setWithdrawError("Invalid token address.");
      return;
    }

    const tokenMeta = tokenMetaByAddress[normalizedToken];
    if (normalizedToken !== ethers.ZeroAddress && tokenMeta?.exists === false) {
      setWithdrawError("Cannot withdraw token that doesn't exist on connected chain.");
      return;
    }

    setWithdrawLoading(true);
    setWithdrawError(null);
    try {
      const { signer } = await getConnectedSigner();
      const contract = new ethers.Contract(marketplaceAddress, MARKETPLACE_READ_ABI, signer);
      const tx = await contract.withdraw(normalizedToken);
      setWithdrawTxs((prev) => [tx.hash, ...prev].slice(0, 6));
      await tx.wait();
      await refreshPendingBalances();
    } catch (error: unknown) {
      setWithdrawError(getErrorMessage(error, "Withdraw failed"));
    } finally {
      setWithdrawLoading(false);
    }
  }, [getConnectedSigner, marketplaceAddress, refreshPendingBalances, tokenMetaByAddress]);

  const withdrawAll = React.useCallback(async () => {
    const withdrawable = pendingByToken.filter(
      (row) => row.amount > 0n && (row.token === ethers.ZeroAddress || tokenMetaByAddress[row.token]?.exists !== false)
    );
    if (withdrawable.length === 0) {
      setWithdrawError("No pending balance available to withdraw.");
      return;
    }

    for (const row of withdrawable) {
      await withdrawToken(row.token);
    }
  }, [pendingByToken, tokenMetaByAddress, withdrawToken]);

  function clientSidebarHoverHandlers(item: ClientSidebarIconKey) {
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
          <div className="rx-muted mt-2 text-sm">Please sign in to access your client dashboard.</div>
          <button className="rx-btn rx-btn-primary mt-5 w-full" onClick={() => router.push("/auth/login")} type="button">
            Go to login
          </button>
        </div>
      </div>
    );
  }

  if (!isClient) {
    return (
      <div className="min-h-screen bg-[color:var(--bg)] grid place-items-center px-6">
        <div className="rx-card p-6 max-w-md text-center">
          <div className="text-lg font-semibold font-display">Client role required</div>
          <div className="rx-muted mt-2 text-sm">
            This dashboard is available only for users with role <span className="font-semibold">CLIENT</span>.
          </div>
          <button className="rx-btn rx-btn-ghost mt-5 w-full" onClick={() => router.push("/dashboard")} type="button">
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const tabInfo = TAB_META[activeTab];
  const tabIcon = tabInfo.icon;
  const nativeTokenSymbol = nativeTokenLabel.startsWith("POL /") ? "POL" : "ETH";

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
                <div className="text-sm font-semibold font-display">Client navigation</div>
                <div className="rx-muted text-xs">Menu</div>
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <Link className="rx-btn rx-btn-ghost px-3 py-2" href="/dashboard" aria-label="Go to dashboard">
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
                {(Object.keys(TAB_META) as ClientTab[]).map((key) => {
                  const meta = TAB_META[key];
                  const Icon = meta.icon;
                  const isActive = activeTab === key;
                  return (
                    <Link
                      key={key}
                      href={meta.path}
                      className={`block w-full rounded-2xl px-3 py-3 text-left text-sm transition ${
                        isActive ? "bg-[color:var(--bg)]/60 shadow-[var(--ring)]" : "hover:bg-[color:var(--bg)]/40"
                      }`}
                      {...clientSidebarHoverHandlers(key)}
                    >
                      <div className="flex items-center gap-2 font-semibold">
                        <ClientSidebarAnimatedIcon item={key} hoveredItem={hoveredSidebarItem} className="shrink-0">
                          <Icon size={16} />
                        </ClientSidebarAnimatedIcon>
                        <span>{meta.title}</span>
                      </div>
                      <div className="rx-muted mt-1 text-xs">{meta.subtitle}</div>
                    </Link>
                  );
                })}
              </div>

              <div className="lg:mt-auto mt-4 px-2 pb-2">
                <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4">
                  <div className="text-xs rx-muted">Provider wallet</div>
                  <div className="mt-1 text-sm font-semibold">{shortAddr(walletAddress)}</div>
                  <div className="rx-muted mt-2 text-xs">Used for service ownership, bookings, and withdrawals.</div>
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
                  <div className="text-xl font-semibold font-display sm:text-2xl flex items-center gap-2">
                    {React.createElement(tabIcon, { size: 20 })}
                    <span>{tabInfo.title}</span>
                  </div>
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
            {activeTab === "my-services" && (
              <section className="flex h-full min-h-0 flex-col gap-4">
                {servicesLoading && <div className="rx-card p-5 text-sm">Loading your services...</div>}
                {servicesError && !servicesLoading && <div className="rx-card p-5 text-sm text-rose-500">{servicesError}</div>}
                {serviceActionError && !servicesLoading && (
                  <div className="rx-card p-5 text-sm text-rose-500">{serviceActionError}</div>
                )}
                {!servicesLoading && !servicesError && myServices.length === 0 && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No services found</div>
                    <div className="rx-muted mt-2 text-sm">
                      You have no services for wallet <span className="font-semibold">{shortAddr(walletAddress)}</span>.
                    </div>
                  </div>
                )}
                {!servicesLoading && !servicesError && myServices.length > 0 && (
                  <>
                    <div ref={listViewportRef} className="min-h-0 flex-1 overflow-hidden">
                      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {visibleMyServices.map((service, index) => {
                          const serviceId = String(service._id ?? "").trim();
                          const canMutate = Boolean(serviceId);
                          const modalOpen = Boolean(editingServiceId || deleteTarget);
                          const addressLine = serviceAddressLine(service.address);
                          const areaLine = serviceAddressArea(service.address);
                          const coordinates = extractServiceCoordinates(service);

                          return (
                            <article data-page-card key={service._id ?? `service-${index}`} className="rx-card min-h-[290px] p-5 flex flex-col">
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm rx-muted">Service</div>
                                  <div className="text-lg font-semibold font-display">{service.title ?? "Untitled"}</div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rx-pill">{serviceTypeLabel(service.serviceType)}</span>
                                  <button
                                    type="button"
                                    className="rx-btn rx-btn-ghost px-3 py-1.5 text-xs"
                                    disabled={!canMutate || modalOpen || saveServiceLoading || deleteServiceLoading}
                                    onClick={() => startEditingService(service)}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    className="rx-btn rx-btn-ghost px-3 py-1.5 text-xs text-rose-500"
                                    disabled={!canMutate || modalOpen || saveServiceLoading || deleteServiceLoading}
                                    onClick={() => openDeleteServicePrompt(service)}
                                  >
                                    Delete
                                  </button>
                                  {service.published === false && <span className="rx-pill text-amber-500">Unpublished</span>}
                                </div>
                              </div>

                              <div className="rx-muted mt-3 text-sm">{service.description ?? "No description"}</div>

                              <div className="mt-auto grid grid-cols-1 gap-3 pt-4">
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="flex items-start gap-2">
                                    <MapPin size={14} className="mt-0.5 shrink-0 text-[color:var(--gold2)]" />
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold break-words">
                                        {addressLine || "Address pending"}
                                      </div>
                                      <div className="rx-muted mt-1 text-xs break-words">
                                        {areaLine || "City/country pending"}
                                      </div>
                                      <div className="rx-muted mt-1 text-[11px]">
                                        {coordinates
                                          ? `lat ${coordinates.latitude.toFixed(5)}, lng ${coordinates.longitude.toFixed(5)}`
                                          : "Coordinates pending geocoding"}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2">
                                  {(service.pricing ?? []).map((price, rowIndex) => (
                                    (() => {
                                      const normalizedToken = normalizeTokenAddress(price.paymentToken);
                                      const tokenMeta = tokenMetaByAddress[normalizedToken];
                                      const isNative = normalizedToken === ethers.ZeroAddress;
                                      const tokenLabel =
                                        tokenMeta?.label ??
                                        (isNative
                                          ? nativeTokenLabel
                                          : ethers.isAddress(normalizedToken)
                                          ? shortAddr(normalizedToken)
                                          : normalizedToken || "N/A");
                                      const tokenUnitSymbol =
                                        tokenMeta?.symbol ??
                                        (isNative
                                          ? nativeTokenSymbolFromLabel(nativeTokenLabel)
                                          : ethers.isAddress(normalizedToken)
                                          ? shortAddr(normalizedToken)
                                          : normalizedToken || "");
                                      const formattedAmount = formatAmountPerUnit(
                                        price.amountPerUnit,
                                        tokenMeta?.decimals ?? (isNative ? 18 : 18)
                                      );
                                      return (
                                        <div
                                          key={`${service._id ?? index}-price-${rowIndex}`}
                                          className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3 text-xs"
                                        >
                                          <div className="rx-muted">Token</div>
                                          <div className="mt-1 font-semibold break-all">{tokenLabel}</div>
                                          <div className="rx-muted mt-2">Amount per unit</div>
                                          <div className="mt-1 font-semibold">
                                            {formattedAmount}
                                            {tokenUnitSymbol ? ` ${tokenUnitSymbol}` : ""}
                                          </div>
                                        </div>
                                      );
                                    })()
                                  ))}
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
                            key={`my-services-page-${page}`}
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

                    {editingServiceId && editDraft && (
                      <div
                        className="fixed inset-0 z-[80] flex items-center justify-center bg-[color:var(--bg)]/55 px-4 py-6 backdrop-blur-md"
                        onClick={() => {
                          if (!saveServiceLoading) cancelEditingService();
                        }}
                      >
                        <div
                          className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rx-scrollbar-none rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)]/88 p-5 shadow-[var(--shadow)] backdrop-blur-xl sm:p-6"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-lg font-semibold font-display">Edit service</div>
                              <div className="rx-muted mt-1 text-sm">
                                {editingService?.title?.trim() || editDraft.title.trim() || "Untitled service"}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                              onClick={cancelEditingService}
                              disabled={saveServiceLoading}
                            >
                              Close
                            </button>
                          </div>

                          <div className="mt-4 space-y-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="text-xs" data-edit-service-type-menu-root="true">
                                <div className="rx-muted mb-1">Service type</div>
                                <div className="relative">
                                  <button
                                    type="button"
                                    className="rx-btn rx-btn-ghost h-[42px] w-full justify-between rounded-xl px-3 py-2 text-sm"
                                    onClick={() => setOpenEditServiceTypeMenu((prev) => !prev)}
                                    aria-haspopup="menu"
                                    aria-expanded={openEditServiceTypeMenu}
                                  >
                                    <span className="truncate">{serviceTypeLabel(editDraft.serviceType)}</span>
                                    <ChevronDown
                                      size={16}
                                      className={`transition-transform duration-200 ${openEditServiceTypeMenu ? "rotate-180" : ""}`}
                                    />
                                  </button>
                                  {openEditServiceTypeMenu && (
                                    <div
                                      role="menu"
                                      className="absolute left-0 z-50 mt-2 w-full overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/92 p-1 shadow-[var(--shadow)] backdrop-blur-xl"
                                    >
                                      {SERVICE_TYPE_OPTIONS.map((option) => (
                                        <button
                                          key={`edit-service-type-${editingServiceId}-${option.value}`}
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setEditDraft((prev) => (prev ? { ...prev, serviceType: option.value } : prev));
                                            setOpenEditServiceTypeMenu(false);
                                          }}
                                          className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55 ${
                                            editDraft.serviceType === option.value ? "font-semibold" : ""
                                          }`}
                                        >
                                          {option.label}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <label className="text-xs">
                                <div className="rx-muted mb-1">Provider address</div>
                                <input
                                  className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                  value={editDraft.providerAddress}
                                  onChange={(event) =>
                                    setEditDraft((prev) => (prev ? { ...prev, providerAddress: event.target.value.trim() } : prev))
                                  }
                                  placeholder="0x..."
                                />
                              </label>
                            </div>

                            <label className="text-xs block">
                              <div className="rx-muted mb-1">Title</div>
                              <input
                                className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                value={editDraft.title}
                                onChange={(event) => setEditDraft((prev) => (prev ? { ...prev, title: event.target.value } : prev))}
                                placeholder="Service title"
                              />
                            </label>

                            <label className="text-xs block">
                              <div className="rx-muted mb-1">Description</div>
                              <textarea
                                className="min-h-24 w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2 outline-none focus:shadow-[var(--ring)]"
                                value={editDraft.description}
                                onChange={(event) =>
                                  setEditDraft((prev) => (prev ? { ...prev, description: event.target.value } : prev))
                                }
                                placeholder="Minimum 10 characters"
                              />
                            </label>

                            <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3 text-xs">
                              <div className="text-xs font-semibold">Service address</div>
                              <div className="rx-muted mt-1">
                                Street and house number are required. Coordinates are geocoded server-side.
                              </div>
                              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <label className="text-xs">
                                  <div className="rx-muted mb-1">Street *</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.street}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, street: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="Main street"
                                  />
                                </label>

                                <label className="text-xs">
                                  <div className="rx-muted mb-1">House number *</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.houseNumber}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, houseNumber: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="12A"
                                  />
                                </label>

                                <label className="text-xs">
                                  <div className="rx-muted mb-1">City</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.city}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, city: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="Belgrade"
                                  />
                                </label>

                                <label className="text-xs">
                                  <div className="rx-muted mb-1">State / region</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.state}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, state: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="Central Serbia"
                                  />
                                </label>

                                <label className="text-xs">
                                  <div className="rx-muted mb-1">Postal code</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.postalCode}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, postalCode: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="11000"
                                  />
                                </label>

                                <label className="text-xs">
                                  <div className="rx-muted mb-1">Country</div>
                                  <input
                                    className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                    value={editDraft.address.country}
                                    onChange={(event) =>
                                      setEditDraft((prev) =>
                                        prev ? { ...prev, address: { ...prev.address, country: event.target.value } } : prev
                                      )
                                    }
                                    placeholder="Serbia"
                                  />
                                </label>
                              </div>
                            </div>

                            <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs font-semibold">Service images</div>
                                  <div className="rx-muted mt-1">
                                    Up to {MAX_SERVICE_IMAGES} images (JPG, PNG, WEBP).
                                  </div>
                                </div>
                                <label className="rx-btn rx-btn-ghost cursor-pointer px-3 py-2 text-xs">
                                  <input
                                    type="file"
                                    className="sr-only"
                                    accept={SERVICE_IMAGE_ACCEPT}
                                    multiple
                                    disabled={
                                      saveServiceLoading ||
                                      editHasUnresolvedImageUrls ||
                                      editImageRefs.length + editPendingImages.length >= MAX_SERVICE_IMAGES
                                    }
                                    onChange={handleEditImageInputChange}
                                  />
                                  Add images
                                </label>
                              </div>

                              {editImageRefs.length === 0 && editPendingImages.length === 0 && (
                                <div className="rx-muted mt-3 rounded-xl border border-dashed border-[color:var(--border)] bg-[color:var(--bg)]/35 p-3">
                                  {editHasUnresolvedImageUrls
                                    ? "Existing images are attached, but this editor only accepts upload keys. Save to update non-image fields."
                                    : "No images selected for this service."}
                                </div>
                              )}

                              {(editImageRefs.length > 0 || editPendingImages.length > 0) && (
                                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                  {editImageRefs.map((imageRef, imageIndex) => {
                                    const previewUrl = editImagePreviewByRef[imageRef] ?? (isHttpImageRef(imageRef) ? imageRef : "");
                                    return (
                                      <div
                                        key={`edit-existing-image-${imageIndex}-${imageRef}`}
                                        className="overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/35"
                                      >
                                        <div className="aspect-[4/3] bg-[color:var(--bg)]/55">
                                          {previewUrl ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={previewUrl} alt={`Service image ${imageIndex + 1}`} className="h-full w-full object-cover" />
                                          ) : (
                                            <div className="rx-muted grid h-full w-full place-items-center px-2 text-center text-[10px] break-all">
                                              {imageRef}
                                            </div>
                                          )}
                                        </div>
                                        <div className="p-2">
                                          <div className="rx-muted truncate text-[10px]">Current image</div>
                                          <button
                                            type="button"
                                            className="mt-1 text-[11px] text-rose-500 hover:underline disabled:cursor-not-allowed disabled:opacity-70"
                                            onClick={() => removeEditExistingImage(imageIndex)}
                                            disabled={saveServiceLoading}
                                          >
                                            Remove
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}

                                  {editPendingImages.map((image) => (
                                    <div
                                      key={`edit-pending-image-${image.id}`}
                                      className="overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/35"
                                    >
                                      <div className="aspect-[4/3] bg-[color:var(--bg)]/55">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={image.previewUrl} alt={image.file.name} className="h-full w-full object-cover" />
                                      </div>
                                      <div className="p-2">
                                        <div className="truncate text-[10px]" title={image.file.name}>
                                          {image.file.name}
                                        </div>
                                        <button
                                          type="button"
                                          className="mt-1 text-[11px] text-rose-500 hover:underline disabled:cursor-not-allowed disabled:opacity-70"
                                          onClick={() => removeEditPendingImage(image.id)}
                                          disabled={saveServiceLoading}
                                        >
                                          Remove
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {editImageError && <div className="mt-3 text-xs text-rose-500">{editImageError}</div>}
                            </div>

                            <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                              <div className="flex items-center justify-between">
                                <div className="text-xs font-semibold">Pricing rows</div>
                                <button
                                  type="button"
                                  className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                                  onClick={() =>
                                    setEditDraft((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            pricing: [...prev.pricing, { paymentToken: "", amountPerUnit: "" }],
                                          }
                                        : prev
                                    )
                                  }
                                >
                                  Add row
                                </button>
                              </div>
                              <div className="mt-3 space-y-2">
                                {editDraft.pricing.map((row, rowIndex) => (
                                  <div
                                    key={`${editingServiceId}-edit-pricing-${rowIndex}`}
                                    className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/35 p-3"
                                  >
                                    <input
                                      className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                      placeholder="Payment token address (0x...)"
                                      value={row.paymentToken}
                                      onChange={(event) =>
                                        setEditDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                pricing: prev.pricing.map((entry, i) =>
                                                  i === rowIndex ? { ...entry, paymentToken: event.target.value.trim() } : entry
                                                ),
                                              }
                                            : prev
                                        )
                                      }
                                    />
                                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                                      <input
                                        className="h-[42px] w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                        placeholder="Amount per unit"
                                        value={row.amountPerUnit}
                                        onChange={(event) =>
                                          setEditDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  pricing: prev.pricing.map((entry, i) =>
                                                    i === rowIndex
                                                      ? { ...entry, amountPerUnit: event.target.value.replace(/[^\d]/g, "") }
                                                      : entry
                                                  ),
                                                }
                                              : prev
                                          )
                                        }
                                      />
                                      <button
                                        type="button"
                                        className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                                        disabled={editDraft.pricing.length <= 1}
                                        onClick={() =>
                                          setEditDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  pricing: prev.pricing.filter((_, i) => i !== rowIndex),
                                                }
                                              : prev
                                          )
                                        }
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                className="rx-btn rx-btn-primary px-4 py-2.5 text-sm"
                                disabled={saveServiceLoading}
                                onClick={() => void saveEditedService()}
                              >
                                {saveServiceLoading ? "Saving..." : "Save changes"}
                              </button>
                              <button
                                type="button"
                                className="rx-btn rx-btn-ghost px-4 py-2.5 text-sm"
                                disabled={saveServiceLoading}
                                onClick={cancelEditingService}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {deleteTarget && (
                      <div
                        className="fixed inset-0 z-[85] flex items-center justify-center bg-[color:var(--bg)]/60 px-4 py-6 backdrop-blur-md"
                        onClick={() => {
                          if (!deleteServiceLoading) closeDeleteServicePrompt();
                        }}
                      >
                        <div
                          className="w-full max-w-lg rounded-3xl border border-[color:var(--border)] bg-[color:var(--surface)]/90 p-5 shadow-[var(--shadow)] backdrop-blur-xl sm:p-6"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="text-lg font-semibold font-display text-rose-500">Delete service</div>
                          <div className="rx-muted mt-2 text-sm">
                            This action cannot be undone. Type <span className="font-semibold">{deleteTarget.title}</span> to confirm.
                          </div>
                          <input
                            className="mt-4 w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/65 px-3 py-2 text-sm outline-none focus:shadow-[var(--ring)]"
                            value={deleteTarget.confirmation}
                            onChange={(event) =>
                              setDeleteTarget((prev) => (prev ? { ...prev, confirmation: event.target.value } : prev))
                            }
                            placeholder="Type service title"
                          />
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              className="rx-btn rx-btn-primary px-3 py-2 text-xs"
                              disabled={deleteTarget.confirmation !== deleteTarget.title || deleteServiceLoading}
                              onClick={() => void confirmDeleteService()}
                            >
                              {deleteServiceLoading ? "Deleting..." : "Delete service"}
                            </button>
                            <button
                              type="button"
                              className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                              disabled={deleteServiceLoading}
                              onClick={closeDeleteServicePrompt}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {serviceActionSuccess && (
                  <div className="pointer-events-none fixed right-4 top-20 z-[95] sm:right-6 sm:top-24">
                    <div className="rx-card pointer-events-auto max-w-sm border-emerald-500/35 bg-[color:var(--surface)]/88 p-4 text-sm text-emerald-500 shadow-[var(--shadow)] backdrop-blur-xl">
                      {serviceActionSuccess}
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === "add-services" && (
              <section className="flex h-full min-h-0 w-full">
                <div className="rx-card flex h-full min-h-0 w-full flex-col overflow-y-auto rx-scrollbar-none p-5">
                  <div className="text-lg font-semibold font-display">Create service</div>
                  <div className="rx-muted mt-2 text-sm">Create a client service entry via `POST /api/services`.</div>

                  <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,420px)]">
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="text-sm" data-service-type-menu-root="true">
                          <div className="rx-muted text-xs mb-1.5">Service type</div>
                          <div className="relative">
                            <button
                              type="button"
                              className="rx-btn rx-btn-ghost h-[42px] w-full justify-between rounded-xl px-3 py-2.5 text-sm"
                              onClick={() => setOpenServiceTypeMenu((prev) => !prev)}
                              aria-haspopup="menu"
                              aria-expanded={openServiceTypeMenu}
                            >
                              <span className="truncate">{serviceTypeLabel(form.serviceType)}</span>
                              <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${openServiceTypeMenu ? "rotate-180" : ""}`}
                              />
                            </button>
                            {openServiceTypeMenu && (
                              <div
                                role="menu"
                                className="absolute left-0 z-50 mt-2 w-full overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/92 p-1 shadow-[var(--shadow)] backdrop-blur-xl"
                              >
                                {SERVICE_TYPE_OPTIONS.map((option) => (
                                  <button
                                    key={`service-type-${option.value}`}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setForm((prev) => ({ ...prev, serviceType: option.value }));
                                      setOpenServiceTypeMenu(false);
                                    }}
                                    className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55 ${
                                      form.serviceType === option.value ? "font-semibold" : ""
                                    }`}
                                  >
                                    {option.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <label className="text-sm">
                          <div className="rx-muted text-xs mb-1.5">Provider address</div>
                          <input
                            className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                            value={form.providerAddress}
                            onChange={(event) => setForm((prev) => ({ ...prev, providerAddress: event.target.value.trim() }))}
                            placeholder="0x..."
                          />
                        </label>
                      </div>

                      <label className="text-sm block">
                        <div className="rx-muted text-xs mb-1.5">Title</div>
                        <input
                          className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                          value={form.title}
                          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                          placeholder="Service title"
                        />
                      </label>

                      <label className="text-sm block">
                        <div className="rx-muted text-xs mb-1.5">Description</div>
                        <textarea
                          className="min-h-36 w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                          value={form.description}
                          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                          placeholder="Minimum 10 characters"
                        />
                      </label>

                      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/35 p-4 text-sm">
                        <div className="text-sm font-semibold">Service address</div>
                        <div className="rx-muted mt-1 text-xs">
                          Street and house number are required. The backend geocodes this address for map usage.
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">Street *</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.street}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, street: event.target.value } }))
                              }
                              placeholder="Main street"
                            />
                          </label>

                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">House number *</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.houseNumber}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, houseNumber: event.target.value } }))
                              }
                              placeholder="12A"
                            />
                          </label>

                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">City</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.city}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, city: event.target.value } }))
                              }
                              placeholder="Belgrade"
                            />
                          </label>

                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">State / region</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.state}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, state: event.target.value } }))
                              }
                              placeholder="Central Serbia"
                            />
                          </label>

                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">Postal code</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.postalCode}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, postalCode: event.target.value } }))
                              }
                              placeholder="11000"
                            />
                          </label>

                          <label className="text-sm">
                            <div className="rx-muted text-xs mb-1.5">Country</div>
                            <input
                              className="w-full rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 outline-none focus:shadow-[var(--ring)]"
                              value={form.address.country}
                              onChange={(event) =>
                                setForm((prev) => ({ ...prev, address: { ...prev.address, country: event.target.value } }))
                              }
                              placeholder="Serbia"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/35 p-4 text-sm xl:mb-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold">Service images</div>
                            <div className="rx-muted mt-1 text-xs">Up to {MAX_SERVICE_IMAGES} images (JPG, PNG, WEBP).</div>
                          </div>
                          <label className="rx-btn rx-btn-ghost cursor-pointer px-3 py-2 text-xs">
                            <input
                              type="file"
                              className="sr-only"
                              accept={SERVICE_IMAGE_ACCEPT}
                              multiple
                              disabled={submitLoading || pendingImages.length >= MAX_SERVICE_IMAGES}
                              onChange={handleImageInputChange}
                            />
                            Add images
                          </label>
                        </div>

                        {pendingImages.length === 0 && (
                          <div className="rx-muted mt-3 rounded-xl border border-dashed border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4 text-xs">
                            No images selected yet.
                          </div>
                        )}

                        {pendingImages.length > 0 && (
                          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {pendingImages.map((image) => (
                              <div
                                key={image.id}
                                className="overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45"
                              >
                                <div className="aspect-[4/3] bg-[color:var(--bg)]/55">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={image.previewUrl}
                                    alt={image.file.name}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                  />
                                </div>
                                <div className="p-2">
                                  <div className="truncate text-xs" title={image.file.name}>
                                    {image.file.name}
                                  </div>
                                  <button
                                    type="button"
                                    className="mt-1 text-xs text-rose-500 hover:underline disabled:cursor-not-allowed disabled:opacity-70"
                                    onClick={() => removePendingImage(image.id)}
                                    disabled={submitLoading}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {imageError && <div className="mt-3 text-xs text-rose-500">{imageError}</div>}
                      </div>
                    </div>

                    <div className="flex min-h-0 flex-col rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/35 p-4 xl:mb-5">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold">Pricing rows</div>
                        <button
                          type="button"
                          className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              pricing: [...prev.pricing, { paymentToken: "", amountPerUnit: "" }],
                            }))
                          }
                        >
                          Add row
                        </button>
                      </div>

                      <div className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto rx-scrollbar-none pr-1">
                        {form.pricing.map((row, index) => (
                          <div key={`pricing-row-${index}`} className="grid grid-cols-1 gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                            <input
                              className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                              placeholder="Payment token address (0x...)"
                              value={row.paymentToken}
                              onChange={(event) =>
                                setForm((prev) => ({
                                  ...prev,
                                  pricing: prev.pricing.map((entry, i) =>
                                    i === index ? { ...entry, paymentToken: event.target.value.trim() } : entry
                                  ),
                                }))
                              }
                            />
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
                              <input
                                className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-3 py-2.5 text-sm outline-none focus:shadow-[var(--ring)]"
                                placeholder="Amount per unit"
                                value={row.amountPerUnit}
                                onChange={(event) =>
                                  setForm((prev) => ({
                                    ...prev,
                                    pricing: prev.pricing.map((entry, i) =>
                                      i === index
                                        ? { ...entry, amountPerUnit: event.target.value.replace(/[^\d]/g, "") }
                                        : entry
                                    ),
                                  }))
                                }
                              />
                              <button
                                type="button"
                                className="rx-btn rx-btn-ghost px-3 py-2 text-xs"
                                disabled={form.pricing.length <= 1}
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    pricing: prev.pricing.filter((_, i) => i !== index),
                                  }))
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={form.published}
                        onClick={() => setForm((prev) => ({ ...prev, published: !prev.published }))}
                        className="mt-4 inline-flex items-center gap-2 text-sm"
                      >
                        <span
                          className={`grid h-5 w-5 place-items-center rounded-md border transition ${
                            form.published
                              ? "border-transparent text-[#0a0a0b]"
                              : "border-[color:var(--border)] bg-[color:var(--bg)]/60 text-transparent"
                          }`}
                          style={
                            form.published
                              ? { background: "linear-gradient(135deg, var(--gold), var(--gold2))" }
                              : undefined
                          }
                        >
                          <Check size={14} strokeWidth={3} />
                        </span>
                        <span>Publish immediately</span>
                      </button>

                      {submitError && <div className="mt-3 text-sm text-rose-500">{submitError}</div>}
                      {submitSuccess && <div className="mt-3 text-sm text-emerald-500">{submitSuccess}</div>}

                      <div className="mt-4 flex items-center gap-2">
                        <button type="button" className="rx-btn rx-btn-primary" disabled={submitLoading} onClick={submitService}>
                          {submitLoading ? "Creating..." : "Create service"}
                        </button>
                        <button
                          type="button"
                          className="rx-btn rx-btn-ghost"
                          onClick={() => {
                            setSubmitError(null);
                            setSubmitSuccess(null);
                            resetAddServiceForm();
                          }}
                        >
                          Reset
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === "booked-services" && (
              <section className="flex h-full min-h-0 flex-col gap-4">
                {bookingsLoading && <div className="rx-card p-5 text-sm">Loading provider bookings...</div>}
                {bookingsError && !bookingsLoading && <div className="rx-card p-5 text-sm text-rose-500">{bookingsError}</div>}
                {!bookingsLoading && !bookingsError && bookings.length === 0 && (
                  <div className="rx-card p-6">
                    <div className="text-lg font-semibold font-display">No bookings yet</div>
                    <div className="rx-muted mt-2 text-sm">Provider bookings will appear here after customer purchases.</div>
                  </div>
                )}
                {!bookingsLoading && !bookingsError && bookings.length > 0 && (
                  <>
                    <div ref={listViewportRef} className="min-h-0 flex-1 overflow-hidden">
                      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        {visibleBookings.map((booking, index) => {
                          const offchainRef = String(booking.offchainRef ?? "");
                          const bookingId = String(booking.bookingId ?? "").trim() || "N/A";
                          const serviceName = resolveBookingServiceName(booking, serviceTitleById);
                          const currentDraft = statusDraft[offchainRef] ?? String(booking.status ?? "PENDING").toUpperCase();
                          const lastRowStart =
                            Math.floor((Math.max(visibleBookings.length, 1) - 1) / Math.max(bookingsGridCols, 1)) *
                            Math.max(bookingsGridCols, 1);
                          const statusMenuOpensUp = index >= lastRowStart;
                          return (
                            <article data-page-card key={booking._id ?? offchainRef ?? `booking-${index}`} className="rx-card p-5">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="text-sm rx-muted">Booking</div>
                                  <div className="text-lg font-semibold font-display break-words">
                                    {serviceName ? `${bookingId} | ${serviceName}` : bookingId}
                                  </div>
                                </div>
                                <span className={`rx-pill ${statusClass(booking.status)}`}>{booking.status ?? "UNKNOWN"}</span>
                              </div>

                              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Service type</div>
                                  <div className="mt-1 font-semibold">{serviceTypeLabel(booking.serviceType)}</div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Token ID</div>
                                  <div className="mt-1 font-semibold">{booking.tokenId ?? "Pending mint"}</div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Period</div>
                                  <div className="mt-1 font-semibold">
                                    {formatEpoch(booking.start)} - {formatEpoch(booking.end)}
                                  </div>
                                </div>
                                <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-3">
                                  <div className="rx-muted text-xs">Units</div>
                                  <div className="mt-1 font-semibold">{booking.units ?? "N/A"}</div>
                                </div>
                              </div>

                              <div className="rx-muted mt-3 text-xs break-all">
                                OffchainRef: {offchainRef || "N/A"} | Recipient: {shortAddr(booking.recipient)}
                              </div>

                              <div className="mt-4 flex flex-wrap items-center gap-2">
                                <div className="relative" data-status-menu-root="true">
                                  <button
                                    type="button"
                                    className="rx-btn rx-btn-ghost max-w-[240px] px-3 py-2 sm:px-4 disabled:cursor-not-allowed disabled:opacity-60"
                                    onClick={() =>
                                      setOpenStatusMenuKey((prev) => (prev === offchainRef ? null : offchainRef))
                                    }
                                    disabled={!offchainRef}
                                    aria-haspopup="menu"
                                    aria-expanded={openStatusMenuKey === offchainRef}
                                  >
                                    <span className="truncate py-0.5">{currentDraft}</span>
                                    <ChevronDown
                                      size={16}
                                      className={`transition-transform duration-200 ${
                                        openStatusMenuKey === offchainRef ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>

                                  {openStatusMenuKey === offchainRef && (
                                    <div
                                      role="menu"
                                      className={`absolute left-0 z-50 w-52 overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)]/92 p-1 shadow-[var(--shadow)] backdrop-blur-xl ${
                                        statusMenuOpensUp ? "bottom-full mb-2" : "top-full mt-2"
                                      }`}
                                    >
                                      {STATUS_OPTIONS.map((status) => (
                                        <button
                                          key={`status-${offchainRef}-${status}`}
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setStatusDraft((prev) => ({ ...prev, [offchainRef]: status }));
                                            setOpenStatusMenuKey(null);
                                          }}
                                          className={`flex w-full items-center rounded-xl px-3 py-2 text-left text-sm transition hover:bg-[color:var(--bg)]/55 ${
                                            currentDraft === status ? "font-semibold" : ""
                                          }`}
                                        >
                                          {status}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  className="rx-btn rx-btn-primary px-4 py-2 text-sm"
                                  onClick={() => void updateBookingStatus(booking)}
                                  disabled={!offchainRef || statusBusy[offchainRef]}
                                >
                                  {statusBusy[offchainRef] ? "Updating..." : "Update status"}
                                </button>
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
                            key={`booked-services-page-${page}`}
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
              </section>
            )}

            {activeTab === "withdraw-funds" && (
              <section className="w-full space-y-4">
                <div className="rx-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-lg font-semibold font-display">Marketplace balances</div>
                      <div className="rx-muted mt-1 text-sm">
                        Reads `pending(provider, token)` and calls `withdraw(token)` from `ServiceMarketplace`.
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" className="rx-btn rx-btn-ghost px-3 py-2" onClick={() => void refreshPendingBalances()}>
                        <RefreshCw size={15} />
                        Refresh
                      </button>
                      <button type="button" className="rx-btn rx-btn-primary px-3 py-2" onClick={() => void withdrawAll()} disabled={withdrawLoading}>
                        Withdraw all
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3">
                    {pendingByToken.length === 0 && !withdrawLoading && (
                      <div className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4 text-sm">
                        No tracked token balances yet. Click <span className="font-semibold">Refresh</span>.
                      </div>
                    )}
                    {pendingByToken.map((row) => (
                      <div
                        key={`pending-${row.token}`}
                        className="rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold">{row.label}</div>
                            <div className="rx-muted mt-1 text-xs break-all">{row.token}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold">
                              {formatAmount(
                                row.token,
                                row.amount,
                                tokenMetaByAddress[row.token]?.decimals ?? 18,
                                row.token === ethers.ZeroAddress
                              )}{" "}
                              {row.token === ethers.ZeroAddress ? nativeTokenSymbol : ""}
                            </div>
                            <div className="rx-muted text-xs">raw: {row.amount.toString()}</div>
                          </div>
                        </div>
                        {tokenMetaByAddress[row.token]?.exists === false && (
                          <div className="mt-2 text-xs text-rose-500">{MISSING_ON_CHAIN_TOKEN_LABEL}</div>
                        )}
                        <div className="mt-3">
                          <button
                            type="button"
                            className="rx-btn rx-btn-ghost px-3 py-2 text-sm"
                            disabled={withdrawLoading || row.amount === 0n || tokenMetaByAddress[row.token]?.exists === false}
                            onClick={() => void withdrawToken(row.token)}
                          >
                            Withdraw token balance
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {withdrawError && <div className="mt-4 text-sm text-rose-500">{withdrawError}</div>}

                  {withdrawTxs.length > 0 && (
                    <div className="mt-4 rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)]/45 p-4">
                      <div className="text-sm font-semibold">Recent withdrawals</div>
                      <div className="mt-2 space-y-1">
                        {withdrawTxs.map((tx) => (
                          <div key={tx} className="rx-muted text-xs break-all">
                            {tx}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {bookings.length > 0 && (
                  <div className="rx-card p-5">
                    <div className="text-sm font-semibold flex items-center gap-2">
                      <CalendarDays size={16} />
                      Provider booking token coverage
                    </div>
                    <div className="rx-muted mt-1 text-xs">
                      Token list is built from your provider bookings so withdrawals can target balances generated by executed purchases.
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {Array.from(
                        new Set(withdrawCoverageTokens)
                      ).map((token) => (
                        <span key={`token-${token}`} className="rx-pill break-all">
                          {tokenMetaByAddress[token]?.label ??
                            (token === ethers.ZeroAddress ? nativeTokenLabel : shortAddr(token))}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
