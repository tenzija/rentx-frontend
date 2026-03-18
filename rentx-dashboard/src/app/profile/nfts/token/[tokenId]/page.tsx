import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import NftDetailShell from "@/components/profile/NftDetailShell";

function normalizeTokenIdParam(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;

  try {
    const parsed = BigInt(raw);
    if (parsed <= 0n) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export default async function Page({ params }: { params: Promise<{ tokenId: string }> }) {
  const { tokenId: rawTokenId } = await params;
  const tokenId = normalizeTokenIdParam(rawTokenId);
  if (!tokenId) {
    redirect("/profile/nfts");
  }

  const nextPath = `/profile/nfts/token/${encodeURIComponent(tokenId)}`;
  const authed = await isAuthedServer();

  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  return <NftDetailShell tokenId={tokenId} />;
}
