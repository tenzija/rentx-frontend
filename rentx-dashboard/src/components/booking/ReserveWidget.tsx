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
  // ✅ add getter so we can auto-detect the booking NFT address
  "function bookingNFT() view returns (address)",
];

const ERC20_ABI = [
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)",
];

// ✅ used to parse mint Transfer logs
const ERC721_TRANSFER_IFACE = new ethers.Interface([
  "event Transfer(address indexed from,address indexed to,uint256 indexed tokenId)",
]);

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
  const { color, htmlColor, ...rest } = props;
  return <ChevronDown {...rest} color="currentColor" size={18} />;
}

function CalendarIcon(props: any) {
  const { color, htmlColor, ...rest } = props;
  return <Calendar {...rest} color="currentColor" size={18} />;
}

export default function ReserveWidget({ service }: { service: Service }) {
  const marketplaceAddress = process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ?? "";
  const expectedChainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID ?? "0");

  // Optional override (not required because we auto-detect via marketplace.bookingNFT())
  const bookingNftEnv = process.env.NEXT_PUBLIC_BOOKING_NFT_ADDRESS ?? "";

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

      "& .MuiOutlinedInput-root, & .MuiInputBase-root, & .MuiPickersOutlinedInput-root, & .MuiPickersInputBase-root": {
        borderRadius: "16px !important",
        overflow: "hidden",
        backgroundColor: "color-mix(in srgb, var(--bg) 60%, transparent)",
        transition: "box-shadow 160ms ease",
      },

      "& .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-notchedOutline, & fieldset": {
        borderRadius: "16px !important",
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
      },
      "&:hover .MuiOutlinedInput-notchedOutline, &:hover .MuiPickersOutlinedInput-notchedOutline, &:hover fieldset": {
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
      },

      "& .MuiOutlinedInput-root.Mui-focused, & .MuiPickersOutlinedInput-root.Mui-focused, & .MuiInputBase-root.Mui-focused, & .MuiPickersInputBase-root.Mui-focused": {
        boxShadow: "var(--ring)",
      },
      "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline, & .MuiPickersOutlinedInput-root.Mui-focused .MuiPickersOutlinedInput-notchedOutline, & .MuiInputBase-root.Mui-focused fieldset": {
        borderColor: "var(--border) !important",
        borderWidth: "1px !important",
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
      "& input:-webkit-autofill": {
        WebkitTextFillColor: "var(--text) !important",
        transition: "background-color 999999s ease-out 0s",
      },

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

  const rxDateFieldSx = React.useMemo(
    () => ({
      ...rxOutlinedSx,
      "& .MuiPickersInputAdornment-root .MuiIconButton-root": {
        color: "var(--muted) !important",
      },
      "& .MuiPickersInputAdornment-root svg": {
        color: "inherit",
        stroke: "currentColor",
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

  async function reserve() {
    try {
      setErr(null);
      setTxHash(null);
      setMintedTokenIds([]); // ✅ reset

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
          items: [
            {
              serviceId: service._id,
              units,
              start,
              end,
              transferable: true,
            },
          ],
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

      // 3) Call marketplace.purchase
      const tx = await marketplace.purchase(quoteStruct, itemStructs, signature, overrides);
      setTxHash(tx.hash);

      const receipt = await tx.wait();
      if (!receipt) throw new Error("Transaction did not return a receipt");

      // ✅ Find BookingNFT address (env override OR marketplace getter)
      let bookingNftAddress: string | null = null;
      if (bookingNftEnv && ethers.isAddress(bookingNftEnv)) {
        bookingNftAddress = bookingNftEnv;
      } else {
        try {
          const addr = (await marketplace.bookingNFT()) as string;
          if (addr && ethers.isAddress(addr)) bookingNftAddress = addr;
        } catch {
          // ignore; parsing will just be best-effort
        }
      }

      // ✅ Parse minted token IDs from Transfer logs (from == 0x0 && to == payer)
      const minted: string[] = [];
      const payerLower = payer.toLowerCase();

      for (const log of receipt.logs as any[]) {
        if (bookingNftAddress && String(log.address).toLowerCase() !== bookingNftAddress.toLowerCase()) continue;

        try {
          const parsed = ERC721_TRANSFER_IFACE.parseLog({
            topics: log.topics,
            data: log.data,
          });

          if (parsed?.name !== "Transfer") continue;

          const from = String(parsed.args.from).toLowerCase();
          const to = String(parsed.args.to).toLowerCase();
          const tokenId = parsed.args.tokenId;

          if (from === ethers.ZeroAddress.toLowerCase() && to === payerLower) {
            minted.push(tokenId.toString());
          }
        } catch {
          // not a Transfer log (or not ERC721) — ignore
        }
      }

      setMintedTokenIds(minted);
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
                  }}
                />
              </div>
            </div>
          </LocalizationProvider>
        )}

        {err && <div className="text-sm text-red-500">{err}</div>}

        {txHash && (
          <div className="rx-muted text-xs break-all">
            Tx: <span className="font-semibold">{txHash}</span>
          </div>
        )}

        {/* ✅ NEW: Minted token IDs */}
        {mintedTokenIds.length > 0 && (
          <div className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/50 p-4">
            <div className="text-xs font-semibold">Minted token IDs</div>
            <div className="rx-muted mt-2 text-xs break-all">
              {mintedTokenIds.join(", ")}
            </div>
          </div>
        )}

        <button className="rx-btn rx-btn-primary w-full" disabled={loading} onClick={reserve} type="button">
          {loading ? "Reserving..." : "Reserve now"} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
