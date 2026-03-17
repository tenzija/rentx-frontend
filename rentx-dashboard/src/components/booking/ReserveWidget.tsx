"use client";

import * as React from "react";
import Link from "next/link";
import { ethers } from "ethers";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Calendar, CheckCircle2, ChevronDown, Sparkles, X } from "lucide-react";

import {
  FormControl,
  MenuItem,
  OutlinedInput,
  Select,
  Tooltip,
  ListItemText,
  Box,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";

import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import type { Dayjs } from "dayjs";

type Pricing = { paymentToken: string; amountPerUnit: string };
type Service = {
  _id: string;
  serviceType: number;
  title: string;
  description: string;
  providerAddress: string;
  pricing: Pricing[];
};
type AuthMeResponse = {
  authed?: boolean;
};

const MARKETPLACE_ABI = [
  "function purchase((address payer,address recipient,address paymentToken,uint256 totalAmount,uint256 nonce,uint64 expiresAt) q,(uint8 serviceType,uint64 start,uint64 end,uint32 units,address provider,uint256 price,bytes32 offchainRef,bytes32 metadataHash,bool transferable)[] items,bytes quoteSignature) payable returns (uint256[])",
];

const ERC20_ABI = [
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)",
];
const ERC20_SYMBOL_ABI = ["function symbol() view returns (string)"] as const;

function shortAddr(a: string) {
  if (!a?.startsWith("0x") || a.length < 10) return a ?? "";
  return `${a.slice(0, 6)}...${a.slice(-4)}`;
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

function shortHash(value?: string | null) {
  if (!value) return "N/A";
  if (value.length <= 16) return value;
  return `${value.slice(0, 10)}...${value.slice(-8)}`;
}

function toUnixSeconds(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return Math.floor(d.getTime() / 1000);
}

function isRentType(serviceType: number) {
  return serviceType === 1 || serviceType === 2;
}

function SelectIcon(props: any) {
  const { color, htmlColor, ownerState, ...rest } = props;
  return <ChevronDown {...rest} color="currentColor" size={18} />;
}

function CalendarIcon(props: any) {
  const { color, htmlColor, ownerState, ...rest } = props;
  return <Calendar {...rest} color="currentColor" size={18} />;
}

const ERC721_TRANSFER_TOPIC0 = ethers.id("Transfer(address,address,uint256)").toLowerCase();

function topicToAddress(topic: string): string {
  // topic is 32-byte hex (0x + 64 chars). Address is the last 20 bytes.
  return ethers.getAddress("0x" + topic.slice(-40));
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function isSessionAuthed(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/me", {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
    });
    const data = (await res.json().catch(() => ({}))) as AuthMeResponse;
    return Boolean(data?.authed);
  } catch {
    return false;
  }
}

function defaultExplorerBaseUrl(chainId?: bigint) {
  switch (chainId) {
    case 1n:
      return "https://etherscan.io";
    case 11155111n:
      return "https://sepolia.etherscan.io";
    case 137n:
      return "https://polygonscan.com";
    case 80002n:
      return "https://amoy.polygonscan.com";
    case 56n:
      return "https://bscscan.com";
    case 97n:
      return "https://testnet.bscscan.com";
    case 43114n:
      return "https://snowtrace.io";
    case 43113n:
      return "https://testnet.snowtrace.io";
    case 10n:
      return "https://optimistic.etherscan.io";
    case 11155420n:
      return "https://sepolia-optimism.etherscan.io";
    case 42161n:
      return "https://arbiscan.io";
    case 421614n:
      return "https://sepolia.arbiscan.io";
    case 8453n:
      return "https://basescan.org";
    case 84532n:
      return "https://sepolia.basescan.org";
    default:
      return "";
  }
}

const SUCCESS_PARTICLES = [
  { top: "14%", left: "11%", size: 8, delay: 0.02, color: "rgba(242,201,76,0.95)" },
  { top: "19%", left: "88%", size: 7, delay: 0.08, color: "rgba(255,238,181,0.95)" },
  { top: "56%", left: "7%", size: 7, delay: 0.14, color: "rgba(200,155,44,0.96)" },
  { top: "62%", left: "93%", size: 6, delay: 0.2, color: "rgba(242,201,76,0.94)" },
  { top: "87%", left: "17%", size: 8, delay: 0.26, color: "rgba(255,230,150,0.93)" },
  { top: "84%", left: "82%", size: 7, delay: 0.32, color: "rgba(200,155,44,0.9)" },
] as const;

export default function ReserveWidget({ service }: { service: Service }) {
  const marketplaceAddress = process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ?? "";
  const expectedChainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID ?? "0");

  const [units, setUnits] = React.useState<number>(1);
  const unitsRef = React.useRef<HTMLInputElement | null>(null);

  const [startDate, setStartDate] = React.useState<Dayjs | null>(null);
  const [endDate, setEndDate] = React.useState<Dayjs | null>(null);

  const [paymentToken, setPaymentToken] = React.useState<string>(
    service.pricing?.[0]?.paymentToken ?? ethers.ZeroAddress
  );
  const [tokenSymbolByAddress, setTokenSymbolByAddress] = React.useState<Record<string, string>>({});

  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [txHash, setTxHash] = React.useState<string | null>(null);
  const [mintedTokenIds, setMintedTokenIds] = React.useState<string[]>([]);
  const [successModalOpen, setSuccessModalOpen] = React.useState(false);
  const explorerBaseUrl = React.useMemo(() => {
    const configured = String(process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL ?? "").trim();
    if (configured) return configured.replace(/\/+$/g, "");
    return defaultExplorerBaseUrl(expectedChainId);
  }, [expectedChainId]);
  const txExplorerUrl = React.useMemo(() => {
    if (!txHash || !explorerBaseUrl) return "";
    return `${explorerBaseUrl}/tx/${txHash}`;
  }, [explorerBaseUrl, txHash]);
  const reduceMotion = useReducedMotion();

  const mintedSummary = React.useMemo(() => {
    if (mintedTokenIds.length === 0) return "Property Access Pass ready";
    if (mintedTokenIds.length === 1) return `Property Access Pass #${mintedTokenIds[0]}`;
    return `${mintedTokenIds.length} Property Access Passes ready`;
  }, [mintedTokenIds]);

  React.useEffect(() => {
    if (!successModalOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSuccessModalOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [successModalOpen]);

  React.useEffect(() => {
    let cancelled = false;

    async function loadPaymentTokenSymbols() {
      const tokens = Array.from(
        new Set(
          (service.pricing ?? [])
            .map((price) => normalizeTokenAddress(price.paymentToken))
            .filter((token) => token.length > 0)
        )
      );

      if (tokens.length === 0) {
        if (!cancelled) setTokenSymbolByAddress({});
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

      const nextSymbols: Record<string, string> = {};

      await Promise.all(
        tokens.map(async (token) => {
          if (token === ethers.ZeroAddress) {
            nextSymbols[token] = "Native";
            return;
          }

          if (!ethers.isAddress(token)) {
            nextSymbols[token] = shortAddr(token);
            return;
          }

          if (!provider) {
            nextSymbols[token] = shortAddr(token);
            return;
          }

          try {
            const contract = new ethers.Contract(token, ERC20_SYMBOL_ABI, provider);
            const symbolRaw = await contract.symbol();
            const symbol = String(symbolRaw ?? "").trim();
            nextSymbols[token] = symbol || shortAddr(token);
          } catch {
            nextSymbols[token] = shortAddr(token);
          }
        })
      );

      if (!cancelled) setTokenSymbolByAddress(nextSymbols);
    }

    void loadPaymentTokenSymbols();
    return () => {
      cancelled = true;
    };
  }, [service.pricing]);

  /**
   * RX look for MUI outlined fields:
   * - Keep ONLY your var(--ring) glow
   * - Remove MUI focus accent (no colored/thick outline)
   * - Also works for DatePicker PickersTextField
   */
  const rxOutlinedSx = React.useMemo(
    () => ({
      fontFamily: "var(--font-body)",

      // Apply to both standard inputs AND pickers inputs
      "& .MuiOutlinedInput-root, & .MuiInputBase-root, & .MuiPickersOutlinedInput-root, & .MuiPickersInputBase-root": {
        borderRadius: "16px !important",
        overflow: "hidden",
        backgroundColor: "color-mix(in srgb, var(--bg) 60%, transparent)",
        transition: "box-shadow 160ms ease",
      },

      // Keep outline neutral ALWAYS (no hover black, no focus blue)
      "& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline, & fieldset": {
        borderRadius: "16px !important",
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
      },
      "&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline, &:hover fieldset": {
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
      },

      // Only your glow; keep outline neutral
      "& .MuiOutlinedInput-root.Mui-focused, & .MuiPickersOutlinedInput-root.Mui-focused, & .MuiInputBase-root.Mui-focused, & .MuiPickersInputBase-root.Mui-focused": {
        boxShadow: "var(--ring)",
      },
      "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-root.Mui-focused .MuiPickersOutlinedInput-notchedOutline, & .MuiInputBase-root.Mui-focused fieldset": {
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
      },

      // Regular input text (Select, etc.)
      "& input, & .MuiInputBase-input, & .MuiPickersInputBase-input, & .MuiPickersOutlinedInput-input, & .MuiOutlinedInput-input": {
        color: "var(--text) !important",
        WebkitTextFillColor: "var(--text) !important",
        backgroundColor: "transparent",
        caretColor: "var(--text)",
      },
      "& input::placeholder": {
        color: "var(--muted)",
        opacity: 1,
      },
      "& input:-webkit-autofill": {
        WebkitTextFillColor: "var(--text) !important",
        transition: "background-color 999999s ease-out 0s",
      },

      // DatePicker visible text is not an input; it is PickersSectionList (spans/div).
      "& .MuiPickersSectionList-root": {
        color: "var(--text) !important",
        caretColor: "var(--text)",
      },
      "& .MuiPickersSectionList-section, & .MuiPickersSectionList-sectionContent": {
        color: "var(--text) !important",
      },
      "& .MuiPickersSectionList-sectionSeparator": {
        color: "var(--muted) !important",
      },

      // Calendar icon button inside DatePicker field
      "& .MuiIconButton-root": {
        color: "var(--muted)",
      },
      "& .MuiIconButton-root:hover": {
        backgroundColor: "color-mix(in srgb, var(--surface) 65%, transparent)",
      },
      "& .MuiIconButton-root.Mui-focusVisible": {
        outline: "none",
        boxShadow: "none",
        backgroundColor: "transparent",
      },
    }),
    []
  );

  // Compact version just for Start/End fields (smaller)
  const rxDateFieldSx = React.useMemo(
    () => ({
      ...rxOutlinedSx,
      // Calendar icon button inside DatePicker field
      "& .MuiPickersInputAdornment-root .MuiIconButton-root": {
        color: "var(--muted) !important",
      },
      "& .MuiPickersInputAdornment-root svg": {
        color: "inherit",         // ensures currentColor flows
        stroke: "currentColor",   // lucide uses stroke
      },
      "& input, & .MuiInputBase-input, & .MuiPickersInputBase-input, & .MuiPickersOutlinedInput-input, & .MuiOutlinedInput-input": {
        color: "var(--text) !important",
        WebkitTextFillColor: "var(--text) !important",
        backgroundColor: "transparent",
        caretColor: "var(--text)",
      },
      "& input::placeholder": {
        color: "var(--muted)",
        opacity: 1,
      },
      "& .MuiPickersSectionList-section[aria-selected='true'], & .MuiPickersSectionList-section.Mui-selected": {
        backgroundColor: "color-mix(in srgb, var(--gold) 20%, transparent) !important",
        borderRadius: "6px",
      },
      "& .MuiPickersSectionList-section:focus, & .MuiPickersSectionList-sectionContent:focus": {
        outline: "none",
      },
      // Optional but helps some Chrome autofill edge-cases:
      "& input:-webkit-autofill": {
        WebkitTextFillColor: "var(--text) !important",
        transition: "background-color 999999s ease-out 0s",
      },
      "& .MuiIconButton-root": {
        padding: "6px",
      },
    }),
    [rxOutlinedSx]
  );

  const rxDatePickerUiSx = React.useMemo(
    () => ({
      // Paper / dialog shell
      "&.MuiPaper-root, & .MuiPaper-root, & .MuiDialog-paper": {
        borderRadius: "16px",
        backgroundColor: "color-mix(in srgb, var(--surface) 92%, transparent)",
        border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
        boxShadow: "var(--shadow)",
        color: "var(--text)",
      },

      // Header / nav
      "& .MuiPickersCalendarHeader-label": {
        fontFamily: "var(--font-display)",
        color: "var(--text)",
      },
      "& .MuiSvgIcon-root": {
        color: "var(--muted)",
      },
      "& .MuiPickersArrowSwitcher-button, & .MuiPickersCalendarHeader-switchViewButton": {
        color: "var(--muted)",
      },
      "& .MuiPickersArrowSwitcher-button:hover, & .MuiPickersCalendarHeader-switchViewButton:hover": {
        backgroundColor: "color-mix(in srgb, var(--gold) 12%, transparent)",
      },
      "& .MuiPickersArrowSwitcher-button.Mui-focusVisible, & .MuiPickersCalendarHeader-switchViewButton.Mui-focusVisible": {
        backgroundColor: "color-mix(in srgb, var(--gold) 16%, transparent)",
        outline: "none",
      },

      // Day cells
      "& .MuiPickersDay-root": {
        fontFamily: "var(--font-body)",
        color: "var(--text)",
      },
      "& .MuiPickersDay-root:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 10%, transparent)",
      },
      "& .MuiPickersDay-root.Mui-focusVisible:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 18%, transparent) !important",
        outline: "none",
      },
      "& .MuiPickersDay-root.Mui-focusVisible:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 24%, transparent) !important",
      },
      "& .MuiPickersDay-root.Mui-selected": {
        backgroundColor: "var(--gold2)",
        color: "#0a0a0b",
      },
      "& .MuiPickersDay-root.Mui-selected:hover": {
        backgroundColor: "var(--gold)",
      },
      "& .MuiPickersDay-root.MuiPickersDay-today:not(.Mui-selected)": {
        borderColor: "color-mix(in srgb, var(--gold2) 70%, transparent)",
      },

      // Month / Year buttons (these are often the leftover blue ones)
      "& .MuiPickersMonth-monthButton, & .MuiPickersYear-yearButton": {
        color: "var(--text)",
        fontFamily: "var(--font-body)",
      },
      "& .MuiPickersMonth-monthButton:hover:not(.Mui-selected), & .MuiPickersYear-yearButton:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 10%, transparent)",
      },
      "& .MuiPickersMonth-monthButton.Mui-focusVisible:not(.Mui-selected), & .MuiPickersYear-yearButton.Mui-focusVisible:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 16%, transparent)",
        outline: "none",
      },
      "& .MuiPickersMonth-monthButton.Mui-selected, & .MuiPickersYear-yearButton.Mui-selected": {
        backgroundColor: "var(--gold2) !important",
        color: "#0a0a0b !important",
      },
      "& .MuiPickersMonth-monthButton.Mui-selected:hover, & .MuiPickersYear-yearButton.Mui-selected:hover": {
        backgroundColor: "var(--gold) !important",
      },

      // Mobile toolbar / selected toolbar text (can be blue on small screens)
      "& .MuiPickersToolbar-root, & .MuiDatePickerToolbar-root": {
        color: "var(--text)",
      },
      "& .MuiPickersToolbarText-root": {
        color: "color-mix(in srgb, var(--text) 70%, transparent)",
      },
      "& .MuiPickersToolbarText-root.Mui-selected": {
        color: "var(--gold2) !important",
      },

      // Mobile action buttons (OK / Cancel) can be blue by default
      "& .MuiPickersActionBar-root .MuiButton-root": {
        color: "var(--gold2)",
        fontFamily: "var(--font-body)",
      },
      "& .MuiPickersActionBar-root .MuiButton-root:hover": {
        backgroundColor: "color-mix(in srgb, var(--gold) 12%, transparent)",
      },
      "& .MuiPickersActionBar-root .MuiButton-root.Mui-focusVisible": {
        backgroundColor: "color-mix(in srgb, var(--gold) 16%, transparent)",
      },
    }),
    []
  );

    const rxPickerDaySlotSx = React.useMemo(
    () => ({
      fontFamily: "var(--font-body)",
      color: "var(--text)",

      "&:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 10%, transparent)",
      },

      // non-selected keyboard focus
      "&.Mui-focusVisible:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 18%, transparent) !important",
        outline: "none",
      },
      "&.Mui-focusVisible:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 24%, transparent) !important",
      },

      // selected day
      "&.Mui-selected": {
        backgroundColor: "var(--gold2) !important",
        color: "#0a0a0b !important",
      },
      "&.Mui-selected:hover": {
        backgroundColor: "var(--gold) !important",
      },

      // selected + focusVisible (this is often the leftover blue)
      "&.Mui-selected.Mui-focusVisible": {
        backgroundColor: "var(--gold) !important",
        color: "#0a0a0b !important",
        outline: "none",
      },

      // today ring when not selected
      "&.MuiPickersDay-today:not(.Mui-selected)": {
        borderColor: "color-mix(in srgb, var(--gold2) 70%, transparent)",
      },
    }),
    []
  );

  const rxPickerYearMonthButtonSx = React.useMemo(
    () => ({
      color: "var(--text)",
      fontFamily: "var(--font-body)",

      "&:hover:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 10%, transparent)",
      },

      "&.Mui-focusVisible:not(.Mui-selected)": {
        backgroundColor: "color-mix(in srgb, var(--gold) 16%, transparent) !important",
        outline: "none",
      },

      "&.Mui-selected": {
        backgroundColor: "var(--gold2) !important",
        color: "#0a0a0b !important",
      },
      "&.Mui-selected:hover": {
        backgroundColor: "var(--gold) !important",
      },

      // selected + focusVisible (year/month blue fix)
      "&.Mui-selected.Mui-focusVisible": {
        backgroundColor: "var(--gold) !important",
        color: "#0a0a0b !important",
        outline: "none",
      },
    }),
    []
  );

  async function reserve() {
    try {
      setErr(null);
      setTxHash(null);
      setMintedTokenIds([]);
      setSuccessModalOpen(false);

      if (!marketplaceAddress || !ethers.isAddress(marketplaceAddress)) {
        throw new Error("Missing NEXT_PUBLIC_MARKETPLACE_ADDRESS");
      }

      if (!(window as any).ethereum) {
        throw new Error("No wallet found. Install MetaMask (or another EIP-1193 wallet).");
      }

      let start = 0;
      let end = 0;
      if (isRentType(service.serviceType)) {
        const s = startDate?.format("YYYY-MM-DD") ?? "";
        const e = endDate?.format("YYYY-MM-DD") ?? "";
        if (!s || !e) throw new Error("Please select start and end dates");

        start = toUnixSeconds(s);
        end = toUnixSeconds(e);
        if (end <= start) throw new Error("End date must be after start date");
      }

      const safeUnits = Math.max(1, Math.floor(Number(units) || 1));

      setLoading(true);

      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const payer = await signer.getAddress();

      const net = await provider.getNetwork();
      if (expectedChainId !== 0n && net.chainId !== expectedChainId) {
        throw new Error(`Wrong network. Expected chainId=${expectedChainId}, got=${net.chainId}`);
      }

      const authedBeforePurchase = await isSessionAuthed();
      if (!authedBeforePurchase) {
        // Do not block purchase on this probe alone. Some backend setups may
        // report an auth false-negative here while access token auth is still usable.
      }

      const quoteRes = await fetch("/api/quotes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          payer,
          recipient: payer,
          paymentToken,
          items: Array.from({ length: safeUnits }, () => ({
              serviceId: service._id,
              units: 1,
              start,
              end,
              transferable: true,
            })),
        }),
      });

      const qj = await quoteRes.json().catch(() => ({} as any));
      if (!quoteRes.ok) throw new Error(qj?.error ?? "Failed to create quote");

      const payload = qj?.quote ? qj : qj?.ok ? qj : null;
      if (!payload) throw new Error("Unexpected quote response shape");

      const q = payload.quote;
      const items = payload.items;
      const signature = payload.signature as string;

      if (!q || !items || !signature) {
        throw new Error("Quote response missing fields (quote/items/signature)");
      }

      const quoteStruct = {
        payer: q.payer as string,
        recipient: q.recipient as string,
        paymentToken: q.paymentToken as string,
        totalAmount: BigInt(q.totalAmount),
        nonce: BigInt(q.nonce),
        expiresAt: BigInt(q.expiresAt),
      };

      const itemStructs = items.map((it: any) => ({
        serviceType: Number(it.serviceType),
        start: BigInt(it.start ?? 0),
        end: BigInt(it.end ?? 0),
        units: Number(it.units),
        provider: it.provider as string,
        price: BigInt(it.price),
        offchainRef: it.offchainRef as string,
        metadataHash: it.metadataHash as string,
        transferable: Boolean(it.transferable),
      }));

      if (paymentToken.toLowerCase() !== ethers.ZeroAddress.toLowerCase()) {
        const erc20 = new ethers.Contract(paymentToken, ERC20_ABI, signer);
        const allowance: bigint = await erc20.allowance(payer, marketplaceAddress);
        if (allowance < quoteStruct.totalAmount) {
          const txA = await erc20.approve(marketplaceAddress, quoteStruct.totalAmount);
          await txA.wait();
        }
      }

      const marketplace = new ethers.Contract(marketplaceAddress, MARKETPLACE_ABI, signer);

      const overrides =
        paymentToken.toLowerCase() === ethers.ZeroAddress.toLowerCase()
          ? { value: quoteStruct.totalAmount }
          : {};

      const tx = await marketplace.purchase(quoteStruct, itemStructs, signature, overrides);
      setTxHash(tx.hash);

      const receipt = await tx.wait();
      const receiptStatus = Number((receipt as { status?: number | bigint | null } | null)?.status ?? 1);
      if (receiptStatus !== 1) {
        throw new Error("Transaction reverted");
      }
      setSuccessModalOpen(true);

      // Extract minted ERC-721 tokenIds from logs (mints = from == 0x0).
      const minted: string[] = [];
      const wantTo = String(quoteStruct.recipient ?? payer).toLowerCase();

      for (const log of (receipt?.logs ?? [])) {
        const topics = (log as any)?.topics as string[] | undefined;
        if (!topics || topics.length < 4) continue;

        if (String(topics[0]).toLowerCase() !== ERC721_TRANSFER_TOPIC0) continue;

        try {
          const from = topicToAddress(topics[1]).toLowerCase();
          const to = topicToAddress(topics[2]).toLowerCase();

          if (from !== ethers.ZeroAddress.toLowerCase()) continue;
          if (to !== wantTo) continue;

          const tokenId = BigInt(topics[3]).toString();
          minted.push(tokenId);
        } catch {
          // ignore non-ERC721 / unexpected logs
        }
      }

      if (minted.length > 0) {
        setMintedTokenIds(minted);

        const syncFailures: string[] = [];

        // Sync sequentially to avoid backend nonce collisions when PATCH triggers tx writes.
        for (let idx = 0; idx < itemStructs.length; idx += 1) {
          const item = itemStructs[idx];
          const tokenId = minted[idx];
          if (!tokenId) continue;

          const maxAttempts = 3;
          let synced = false;
          let failedForItem = false;

          for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
            try {
              const syncRes = await fetch(`/api/quotes/offchain/${item.offchainRef}`, {
                method: "PATCH",
                headers: { "content-type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({
                  tokenId: Number(tokenId),
                  status: "CONFIRMED",
                }),
              });

              if (syncRes.ok) {
                synced = true;
                break;
              }

              const syncErr = await syncRes.json().catch(() => ({} as any));
              const message = String(syncErr?.error ?? "Failed to sync booking status/tokenId");
              const authIssue =
                syncRes.status === 401 ||
                syncRes.status === 403 ||
                /(missing access token|unauthori[sz]ed|forbidden)/i.test(message);

              if (authIssue) {
                const authedAfterRefreshAttempt = await isSessionAuthed();
                if (authedAfterRefreshAttempt && attempt < maxAttempts) {
                  await sleep(450 * attempt);
                  continue;
                }
                throw new Error(
                  "Mint succeeded, but session expired before booking sync. Log in again and contact support to backfill tokenId."
                );
              }

              const retryable =
                syncRes.status >= 500 &&
                /(replacement|underpriced|nonce|fee too low)/i.test(message);

              if (!retryable || attempt === maxAttempts) {
                throw new Error(message);
              }

              await sleep(450 * attempt);
            } catch (error: any) {
              const message = String(error?.message ?? "Failed to sync booking status/tokenId");
              const retryable = /(replacement|underpriced|nonce|fee too low|network|timeout)/i.test(message);

              if (!retryable || attempt === maxAttempts) {
                syncFailures.push(message);
                failedForItem = true;
                break;
              }

              await sleep(450 * attempt);
            }
          }

          if (!synced && !failedForItem) {
            syncFailures.push("Failed to sync booking status/tokenId");
          }
        }

        if (syncFailures.length > 0) {
          setErr(
            `Reservation minted, but ${syncFailures.length} booking record(s) failed to sync tokenId/status.`
          );
        }
      }
    } catch (e: any) {
      setErr(e?.message ?? "Reservation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="rx-card p-5">
      <div className="text-sm font-semibold">Reserve (on-chain)</div>
      <div className="rx-muted mt-2 text-sm">
        This will request a signed quote from your backend and then call the ServiceMarketplace contract.
      </div>

      <div className="mt-4 space-y-3">
        {/* Payment token */}
        <div>
          <div className="rx-muted text-xs mb-1.5">Payment token</div>

          <FormControl fullWidth>
            <Select
              value={paymentToken}
              onChange={(e: SelectChangeEvent) => setPaymentToken(String(e.target.value))}
              IconComponent={SelectIcon}
              input={<OutlinedInput />}
              renderValue={(val) => {
                const v = String(val);
                const normalized = normalizeTokenAddress(v);
                const isNative = normalized === ethers.ZeroAddress;
                const label =
                  tokenSymbolByAddress[normalized] ??
                  (isNative ? "Native" : shortAddr(normalized || v));

                return (
                  <Tooltip
                    title={isNative ? "Native" : normalized || v}
                    placement="top"
                    arrow
                    enterDelay={250}
                    componentsProps={{
                      tooltip: {
                        sx: {
                          fontFamily: "var(--font-body)",
                          fontSize: "0.75rem",
                          backgroundColor: "color-mix(in srgb, var(--surface) 92%, transparent)",
                          color: "var(--text)",
                          border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
                          boxShadow: "var(--shadow)",
                          borderRadius: "12px",
                        },
                      },
                      arrow: {
                        sx: {
                          color: "color-mix(in srgb, var(--surface) 92%, transparent)",
                          "&:before": {
                            border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
                          },
                        },
                      },
                    }}
                  >
                    <span>{label}</span>
                  </Tooltip>
                );
              }}
              MenuProps={{
                PaperProps: {
                  sx: {
                    mt: 1,
                    borderRadius: "16px",
                    backgroundColor: "color-mix(in srgb, var(--surface) 92%, transparent)",
                    border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
                    boxShadow: "var(--shadow)",
                    overflow: "hidden",
                    "& .MuiMenuItem-root": {
                      fontFamily: "var(--font-body)",
                      fontSize: "0.875rem",
                      color: "var(--text)",
                      "&:hover": {
                        backgroundColor: "color-mix(in srgb, var(--surface) 70%, transparent)",
                      },
                      "&.Mui-selected": {
                        backgroundColor: "color-mix(in srgb, var(--gold) 18%, transparent)",
                      },
                      "&.Mui-selected:hover": {
                        backgroundColor: "color-mix(in srgb, var(--gold) 24%, transparent)",
                      },
                    },
                  },
                },
              }}
              sx={{
                fontFamily: "var(--font-body)",
                borderRadius: "16px",
                backgroundColor: "color-mix(in srgb, var(--bg) 60%, transparent)",

                "& .MuiSelect-select": {
                  padding: "12px 16px",
                  paddingRight: "44px",
                  fontSize: "0.875rem",
                  color: "var(--text)",
                },

                // Remove MUI focus accent: keep outline neutral + 1px always.
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--border)",
                  borderWidth: "1px",
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: "color-mix(in srgb, var(--border) 92%, transparent)",
                  borderWidth: "1px",
                },
                "&.Mui-focused": {
                  boxShadow: "var(--ring)",
                },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: "var(--border)",
                  borderWidth: "1px",
                },

                "& .MuiSelect-select:focus": {
                  backgroundColor: "transparent",
                },

                "& .MuiSelect-icon": {
                  right: 14,
                  transition: "transform 160ms ease",
                  color: "var(--muted)",
                },
                "& .MuiSelect-iconOpen": {
                  transform: "rotate(180deg)",
                },
              }}
            >
              {(service.pricing ?? []).map((p) => {
                const normalized = normalizeTokenAddress(p.paymentToken);
                const isNative = normalized === ethers.ZeroAddress;
                const full = isNative ? "Native" : normalized || p.paymentToken;
                const label =
                  tokenSymbolByAddress[normalized] ??
                  (isNative ? "Native" : shortAddr(normalized || p.paymentToken));

                return (
                  <MenuItem key={p.paymentToken} value={p.paymentToken}>
                    <Tooltip
                      title={full}
                      placement="right"
                      arrow
                      enterDelay={250}
                      componentsProps={{
                        tooltip: {
                          sx: {
                            fontFamily: "var(--font-body)",
                            fontSize: "0.75rem",
                            backgroundColor: "color-mix(in srgb, var(--surface) 92%, transparent)",
                            color: "var(--text)",
                            border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
                            boxShadow: "var(--shadow)",
                            borderRadius: "12px",
                          },
                        },
                        arrow: {
                          sx: {
                            color: "color-mix(in srgb, var(--surface) 92%, transparent)",
                            "&:before": {
                              border: "1px solid color-mix(in srgb, var(--border) 85%, transparent)",
                            },
                          },
                        },
                      }}
                    >
                      <Box className="flex w-full items-center justify-between gap-3">
                        <ListItemText
                          primary={label}
                          primaryTypographyProps={{
                            sx: {
                              fontFamily: "var(--font-body)",
                              fontSize: "0.875rem",
                              color: "var(--text)",
                            },
                          }}
                        />

                        {!isNative && (
                          <span
                            className="rx-pill"
                            style={{
                              padding: "6px 10px",
                              fontSize: "10px",
                              lineHeight: 1,
                              opacity: 0.9,
                            }}
                          >
                            ERC20
                          </span>
                        )}
                      </Box>
                    </Tooltip>
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
        </div>

        {/* Units */}
        <div>
          <div className="rx-muted text-xs mb-1.5">Units</div>
          <input
            ref={unitsRef}
            className="rx-no-spin w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
            type="number"
            min={1}
            value={units}
            onChange={(e) => setUnits(Number(e.target.value))}
            // Stop mouse wheel from changing the value.
            onWheel={(e) => {
              (e.currentTarget as HTMLInputElement).blur();
            }}
          />
        </div>

        {/* Dates (rent types only) */}
        {isRentType(service.serviceType) && (
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="rx-muted text-xs mb-1.5">Start date</div>
                <DatePicker
                  value={startDate}
                  onChange={(v) => setStartDate(v)}
                  slots={{ openPickerIcon: CalendarIcon }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: "outlined",
                      placeholder: "YYYY-MM-DD",
                      sx: rxDateFieldSx,
                    },
                    openPickerButton: {
                      disableRipple: true,
                      disableFocusRipple: true,
                      sx: { color: "var(--muted) !important" },
                    } as any,

                    day: {
                      sx: rxPickerDaySlotSx,
                    } as any,
                    yearButton: {
                      sx: rxPickerYearMonthButtonSx,
                    } as any,
                    monthButton: {
                      sx: rxPickerYearMonthButtonSx,
                    } as any,

                    popper: {
                      sx: rxDatePickerUiSx,
                    },

                    desktopPaper: {
                      sx: rxDatePickerUiSx,
                    } as any,
                    mobilePaper: {
                      sx: rxDatePickerUiSx,
                    } as any,
                    layout: {
                      sx: rxDatePickerUiSx,
                    } as any,
                  }}
                />
              </div>

              <div>
                <div className="rx-muted text-xs mb-1.5">End date</div>
                <DatePicker
                  value={endDate}
                  onChange={(v) => setEndDate(v)}
                  slots={{ openPickerIcon: CalendarIcon }}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: "outlined",
                      placeholder: "YYYY-MM-DD",
                      sx: rxDateFieldSx,
                    },
                    openPickerButton: {
                      disableRipple: true,
                      disableFocusRipple: true,
                      sx: { color: "var(--muted) !important" },
                    } as any,

                    day: {
                      sx: rxPickerDaySlotSx,
                    } as any,
                    yearButton: {
                      sx: rxPickerYearMonthButtonSx,
                    } as any,
                    monthButton: {
                      sx: rxPickerYearMonthButtonSx,
                    } as any,

                    popper: {
                      sx: rxDatePickerUiSx,
                    },

                    desktopPaper: {
                      sx: rxDatePickerUiSx,
                    } as any,
                    mobilePaper: {
                      sx: rxDatePickerUiSx,
                    } as any,
                    layout: {
                      sx: rxDatePickerUiSx,
                    } as any,
                  }}
                />
              </div>
            </div>
          </LocalizationProvider>
        )}

        {err && <div className="text-sm text-red-500">{err}</div>}

        {txHash && (
          <div className="rx-muted text-xs break-all">
            Transaction hash:{" "}
            {txExplorerUrl ? (
              <a
                href={txExplorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[color:var(--gold2)] underline-offset-2 hover:underline"
              >
                {txHash}
              </a>
            ) : (
              <span className="font-semibold">{txHash}</span>
            )}
          </div>
        )}

        {mintedTokenIds.length > 0 && (
          <div className="rx-muted text-xs break-all">
            Token identification: <span className="font-semibold">{mintedTokenIds.join(", ")}</span>
          </div>
        )}

        <button className="rx-btn rx-btn-primary w-full" disabled={loading} onClick={reserve} type="button">
          {loading ? "Reserving..." : "Reserve now"} <ArrowRight size={16} />
        </button>
      </div>
      </div>

      <AnimatePresence>
        {successModalOpen && (
          <motion.div
            className="fixed inset-0 z-[120] grid place-items-center p-4 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="purchase-success-title"
          >
            <motion.button
              type="button"
              aria-label="Close success modal"
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              onClick={() => setSuccessModalOpen(false)}
            />

            <motion.div
              className="relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-[color:var(--border)] bg-[color:var(--surface)]/95 p-6 shadow-[0_30px_90px_rgba(0,0,0,0.5)] sm:p-8"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 56, scale: 0.84, rotateX: 12 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95, rotateX: 5 }}
              transition={
                reduceMotion
                  ? { duration: 0.24, ease: "easeOut" }
                  : { type: "spring", stiffness: 330, damping: 24, mass: 0.9 }
              }
              style={{ transformPerspective: 1200 }}
            >
              <div className="pointer-events-none absolute inset-0">
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(620px circle at 12% 15%, rgba(242,201,76,0.28), transparent 57%), radial-gradient(650px circle at 88% 14%, rgba(200,155,44,0.24), transparent 58%), linear-gradient(160deg, color-mix(in srgb, var(--surface) 93%, transparent), color-mix(in srgb, var(--surface) 80%, transparent))",
                  }}
                />

                <motion.div
                  className="absolute -left-16 -top-20 h-64 w-64 rounded-full blur-3xl"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(242,201,76,0.72) 0%, rgba(242,201,76,0) 72%)",
                  }}
                  animate={
                    reduceMotion
                      ? undefined
                      : { x: [0, 34, -10, 0], y: [0, -22, 14, 0], scale: [1, 1.18, 0.94, 1] }
                  }
                  transition={reduceMotion ? undefined : { duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
                />

                <motion.div
                  className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full blur-3xl"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(200,155,44,0.68) 0%, rgba(200,155,44,0) 74%)",
                  }}
                  animate={
                    reduceMotion
                      ? undefined
                      : { x: [0, -24, 14, 0], y: [0, 24, -12, 0], scale: [1, 1.16, 0.93, 1] }
                  }
                  transition={reduceMotion ? undefined : { duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                />

                <motion.div
                  className="absolute -inset-x-12 top-[-26%] h-[54%] blur-2xl"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 0%, rgba(242,201,76,0.52) 54%, transparent 100%)",
                  }}
                  animate={reduceMotion ? undefined : { y: [0, 28, -14, 0], x: [0, 22, 0] }}
                  transition={reduceMotion ? undefined : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
                />

                <motion.div
                  className="absolute -inset-x-12 top-[-40%] h-[70%] rotate-[8deg] blur-xl"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent 0%, rgba(255,236,167,0.74) 45%, rgba(255,240,186,0.3) 55%, transparent 100%)",
                  }}
                  initial={{ opacity: 0 }}
                  animate={reduceMotion ? { opacity: 0 } : { opacity: [0, 0.86, 0], x: ["-32%", "14%", "44%"] }}
                  transition={{ duration: 1.05, ease: "easeOut", delay: 0.16 }}
                />

                {!reduceMotion &&
                  SUCCESS_PARTICLES.map((particle, idx) => (
                    <motion.span
                      key={`${particle.top}-${particle.left}-${idx}`}
                      className="absolute rounded-full"
                      style={{
                        top: particle.top,
                        left: particle.left,
                        width: particle.size,
                        height: particle.size,
                        backgroundColor: particle.color,
                        boxShadow: `0 0 18px ${particle.color}`,
                      }}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{
                        opacity: [0, 1, 0],
                        scale: [0.4, 1.15, 0.8],
                        y: [0, -22, -36],
                        x: [0, idx % 2 === 0 ? 8 : -8, idx % 2 === 0 ? -4 : 4],
                      }}
                      transition={{
                        duration: 1.35,
                        delay: 0.3 + particle.delay,
                        ease: "easeOut",
                        repeat: Infinity,
                        repeatDelay: 2.2,
                      }}
                    />
                  ))}
              </div>

              <button
                type="button"
                className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-full border border-[color:var(--border)] bg-[color:var(--bg)]/75 text-[color:var(--muted)] transition hover:text-[color:var(--text)]"
                onClick={() => setSuccessModalOpen(false)}
                aria-label="Close success modal"
              >
                <X size={16} />
              </button>

              <div className="relative z-10">
                <div className="relative mx-auto h-16 w-16">
                  {!reduceMotion && (
                    <>
                      <motion.div
                        className="absolute inset-0 rounded-2xl border border-[color:var(--gold2)]/60"
                        animate={{ opacity: [0.7, 0], scale: [1, 1.46] }}
                        transition={{ duration: 1.2, ease: "easeOut", repeat: Infinity, repeatDelay: 0.15 }}
                      />
                      <motion.div
                        className="absolute inset-0 rounded-2xl border border-[color:var(--gold)]/50"
                        animate={{ opacity: [0.55, 0], scale: [1, 1.68] }}
                        transition={{ duration: 1.2, ease: "easeOut", repeat: Infinity, delay: 0.36, repeatDelay: 0.15 }}
                      />
                    </>
                  )}

                  <motion.div
                    className="relative z-10 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[color:var(--gold)] to-[color:var(--gold2)] text-[#0a0a0b] shadow-[0_18px_45px_rgba(242,201,76,0.42)]"
                    initial={reduceMotion ? { opacity: 1 } : { scale: 0.82, rotate: -8 }}
                    animate={reduceMotion ? { opacity: 1 } : { scale: [0.82, 1.08, 1], rotate: [-8, 4, 0] }}
                    transition={
                      reduceMotion
                        ? undefined
                        : { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.05, times: [0, 0.72, 1] }
                    }
                  >
                    <motion.div
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.66 }}
                      animate={reduceMotion ? { opacity: 1 } : { opacity: [0, 1, 1], scale: [0.66, 1.2, 1] }}
                      transition={
                        reduceMotion
                          ? undefined
                          : { duration: 0.55, ease: "easeOut", delay: 0.16, times: [0, 0.66, 1] }
                      }
                    >
                      <CheckCircle2 size={28} />
                    </motion.div>
                  </motion.div>
                </div>

                <motion.div
                  className="rx-pill mx-auto mt-4 w-fit"
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.9 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  transition={reduceMotion ? undefined : { duration: 0.36, delay: 0.1, ease: "easeOut" }}
                >
                  <Sparkles size={14} />
                  Purchase confirmed
                </motion.div>

                <motion.h3
                  id="purchase-success-title"
                  className="mt-4 text-center text-2xl font-semibold tracking-tight font-display"
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={reduceMotion ? undefined : { duration: 0.38, delay: 0.16, ease: "easeOut" }}
                >
                  {mintedSummary}
                </motion.h3>

                <motion.p
                  className="rx-muted mt-3 text-center text-sm sm:text-[15px]"
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                  transition={reduceMotion ? undefined : { duration: 0.36, delay: 0.23, ease: "easeOut" }}
                >
                  Your purchase is now confirmed on-chain. Open your pass to unlock apartment entry access or continue the
                  ownership handoff flow.
                </motion.p>

                <motion.div
                  className="mt-5 rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/55 px-4 py-3 text-xs"
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                  transition={reduceMotion ? undefined : { duration: 0.34, delay: 0.3, ease: "easeOut" }}
                >
                  <div className="rx-muted">Transaction</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {txExplorerUrl ? (
                      <>
                        <a
                          href={txExplorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[color:var(--gold2)] underline-offset-2 hover:underline"
                        >
                          {shortHash(txHash)}
                        </a>
                        <a
                          href={txExplorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rx-muted text-[11px] uppercase tracking-[0.08em] transition hover:text-[color:var(--gold2)]"
                        >
                          Open explorer
                        </a>
                      </>
                    ) : (
                      <div className="font-semibold">{shortHash(txHash)}</div>
                    )}
                  </div>
                  {mintedTokenIds.length > 0 ? (
                    <div className="rx-muted mt-2">
                      Pass IDs: <span className="font-semibold text-[color:var(--text)]">{mintedTokenIds.join(", ")}</span>
                    </div>
                  ) : null}
                </motion.div>

                <div className="mt-6 flex justify-center">
                  <Link
                    href="/profile/nfts"
                    className="rx-btn rx-btn-primary min-w-[240px] justify-center"
                    onClick={() => setSuccessModalOpen(false)}
                  >
                    View Property Access Pass <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
