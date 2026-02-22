"use client";

import * as React from "react";
import { ethers } from "ethers";
import { ArrowRight, ChevronDown, Calendar } from "lucide-react";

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

const MARKETPLACE_ABI = [
  "function purchase((address payer,address recipient,address paymentToken,uint256 totalAmount,uint256 nonce,uint64 expiresAt) q,(uint8 serviceType,uint64 start,uint64 end,uint32 units,address provider,uint256 price,bytes32 offchainRef,bytes32 metadataHash,bool transferable)[] items,bytes quoteSignature) payable returns (uint256[])",
];

const ERC20_ABI = [
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)",
];

function shortAddr(a: string) {
  if (!a?.startsWith("0x") || a.length < 10) return a ?? "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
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

  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [txHash, setTxHash] = React.useState<string | null>(null);
  const [mintedTokenIds, setMintedTokenIds] = React.useState<string[]>([]);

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

      // ✅ Regular input text (Select, etc.)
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

      // ✅ DatePicker visible text is NOT an input — it's PickersSectionList (spans/div)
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

  // ✅ Compact version just for Start/End fields (smaller)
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

      // ✅ Month / Year buttons (these are often the leftover blue ones)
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

      // ✅ Mobile toolbar / selected toolbar text (can be blue on small screens)
      "& .MuiPickersToolbar-root, & .MuiDatePickerToolbar-root": {
        color: "var(--text)",
      },
      "& .MuiPickersToolbarText-root": {
        color: "color-mix(in srgb, var(--text) 70%, transparent)",
      },
      "& .MuiPickersToolbarText-root.Mui-selected": {
        color: "var(--gold2) !important",
      },

      // ✅ Mobile action buttons (OK / Cancel) can be blue by default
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

      // ✅ selected + focusVisible (this is often the leftover blue)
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

      // ✅ selected + focusVisible (year/month blue fix)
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

      // ✅ Extract minted ERC-721 tokenIds from logs (mints = from == 0x0)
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
                const isNative = v.toLowerCase() === ethers.ZeroAddress.toLowerCase();
                const label = isNative ? "Native" : shortAddr(v);

                return (
                  <Tooltip
                    title={isNative ? "Native" : v}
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

                // ✅ remove MUI focus accent: keep outline neutral + 1px always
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
                const isNative = p.paymentToken === ethers.ZeroAddress;
                const full = isNative ? "Native" : p.paymentToken;
                const label = isNative ? "Native" : shortAddr(p.paymentToken);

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
            // ✅ stop mouse wheel changing the value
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
            Transaction hash: <span className="font-semibold">{txHash}</span>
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
  );
}
