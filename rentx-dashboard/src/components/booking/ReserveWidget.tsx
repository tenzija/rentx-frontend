"use client";

import * as React from "react";
import { ethers } from "ethers";
import { ArrowRight } from "lucide-react";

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

function toUnixSeconds(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return Math.floor(d.getTime() / 1000);
}

function isRentType(serviceType: number) {
  return serviceType === 1 || serviceType === 2;
}

export default function ReserveWidget({ service }: { service: Service }) {
  const marketplaceAddress = process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ?? "";
  const expectedChainId = BigInt(process.env.NEXT_PUBLIC_CHAIN_ID ?? "0");

  const [units, setUnits] = React.useState<number>(1);
  const [startDate, setStartDate] = React.useState<string>("");
  const [endDate, setEndDate] = React.useState<string>("");

  const [paymentToken, setPaymentToken] = React.useState<string>(
    service.pricing?.[0]?.paymentToken ?? ethers.ZeroAddress
  );

  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [txHash, setTxHash] = React.useState<string | null>(null);

  async function reserve() {
    try {
      setErr(null);
      setTxHash(null);

      if (!marketplaceAddress || !ethers.isAddress(marketplaceAddress)) {
        throw new Error("Missing NEXT_PUBLIC_MARKETPLACE_ADDRESS");
      }

      if (!(window as any).ethereum) {
        throw new Error("No wallet found. Install MetaMask (or another EIP-1193 wallet).");
      }

      // Rent validations
      let start = 0;
      let end = 0;
      if (isRentType(service.serviceType)) {
        if (!startDate || !endDate) throw new Error("Please select start and end dates");
        start = toUnixSeconds(startDate);
        end = toUnixSeconds(endDate);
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

      // 1) Ask backend to create quote (signed)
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

      // Option A: accept direct backend payload OR proxy { ok: true, ...payload }
      const payload = qj?.quote ? qj : (qj?.ok ? qj : null);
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

      // 2) If ERC20 payment, ensure approval
      if (paymentToken.toLowerCase() !== ethers.ZeroAddress.toLowerCase()) {
        const erc20 = new ethers.Contract(paymentToken, ERC20_ABI, signer);
        const allowance: bigint = await erc20.allowance(payer, marketplaceAddress);
        if (allowance < quoteStruct.totalAmount) {
          const txA = await erc20.approve(marketplaceAddress, quoteStruct.totalAmount);
          await txA.wait();
        }
      }

      // 3) Call marketplace.purchase
      const marketplace = new ethers.Contract(marketplaceAddress, MARKETPLACE_ABI, signer);

      const overrides =
        paymentToken.toLowerCase() === ethers.ZeroAddress.toLowerCase()
          ? { value: quoteStruct.totalAmount }
          : {};

      const tx = await marketplace.purchase(quoteStruct, itemStructs, signature, overrides);
      setTxHash(tx.hash);
      await tx.wait();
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
        <div>
          <div className="rx-muted text-xs mb-1.5">Payment token</div>
          <select
            className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
            value={paymentToken}
            onChange={(e) => setPaymentToken(e.target.value)}
          >
            {(service.pricing ?? []).map((p) => (
              <option key={p.paymentToken} value={p.paymentToken}>
                {p.paymentToken === ethers.ZeroAddress ? "Native" : p.paymentToken}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="rx-muted text-xs mb-1.5">Units</div>
          <input
            className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
            type="number"
            min={1}
            value={units}
            onChange={(e) => setUnits(Number(e.target.value))}
          />
        </div>

        {isRentType(service.serviceType) && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="rx-muted text-xs mb-1.5">Start date</div>
              <input
                className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <div className="rx-muted text-xs mb-1.5">End date</div>
              <input
                className="w-full rounded-2xl border border-[color:var(--border)] bg-[color:var(--bg)]/60 px-4 py-3 text-sm outline-none focus:shadow-[var(--ring)]"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        )}

        {err && <div className="text-sm text-red-500">{err}</div>}

        {txHash && (
          <div className="rx-muted text-xs break-all">
            Tx: <span className="font-semibold">{txHash}</span>
          </div>
        )}

        <button className="rx-btn rx-btn-primary w-full" disabled={loading} onClick={reserve} type="button">
          {loading ? "Reserving..." : "Reserve now"} <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
