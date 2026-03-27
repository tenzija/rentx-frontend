import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ethers } from "ethers";
import { ACCESS_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

export const runtime = "nodejs";

type ServicePricingRow = {
  paymentToken?: string;
  amountPerUnit?: string;
  tokenSymbol?: string;
  tokenDecimals?: number;
  tokenPriceEur?: number | null;
  amountPerUnitEur?: number | null;
  [key: string]: unknown;
};

type ServiceItem = {
  pricing?: ServicePricingRow[];
  [key: string]: unknown;
};

type ServicesResponseBody = {
  items?: ServiceItem[];
  [key: string]: unknown;
};

type TokenMeta = {
  symbol: string;
  decimals: number;
};

type TokenMetaCacheEntry = TokenMeta & {
  cachedAt: number;
};

type TokenPriceCacheEntry = {
  eur: number | null;
  cachedAt: number;
};

type CoingeckoContractMeta = {
  symbol?: string;
  decimals?: number;
};

type CoingeckoContractMetaCacheEntry = {
  meta: CoingeckoContractMeta | null;
  cachedAt: number;
};

const ERC20_META_ABI = [
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
] as const;

const TOKEN_META_CACHE_TTL_MS = 10 * 60 * 1000;
const TOKEN_PRICE_CACHE_TTL_MS = 2 * 60 * 1000;
const COINGECKO_CONTRACT_META_CACHE_TTL_MS = 10 * 60 * 1000;
const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
const REQUEST_TIMEOUT_MS = 5000;

const tokenMetaCache = new Map<string, TokenMetaCacheEntry>();
const tokenPriceEurCache = new Map<string, TokenPriceCacheEntry>();
const coingeckoContractMetaCache = new Map<string, CoingeckoContractMetaCacheEntry>();

const SYMBOL_TO_COINGECKO_ID: Record<string, string> = {
  ETH: "ethereum",
  WETH: "weth",
  BTC: "bitcoin",
  WBTC: "wrapped-bitcoin",
  USDT: "tether",
  USDC: "usd-coin",
  DAI: "dai",
  LINK: "chainlink",
  BNB: "binancecoin",
  MATIC: "matic-network",
  POL: "matic-network",
  AVAX: "avalanche-2",
  SOL: "solana",
};

const COINGECKO_PLATFORM_BY_CHAIN_ID: Record<number, string> = {
  1: "ethereum",
  11155111: "ethereum",
  10: "optimistic-ethereum",
  56: "binance-smart-chain",
  97: "binance-smart-chain",
  137: "polygon-pos",
  80001: "polygon-pos",
  80002: "polygon-pos",
  8453: "base",
  42161: "arbitrum-one",
  43114: "avalanche",
  43113: "avalanche",
};

const COINGECKO_NATIVE_ID_BY_CHAIN_ID: Record<number, string> = {
  1: "ethereum",
  10: "ethereum",
  56: "binancecoin",
  97: "binancecoin",
  137: "matic-network",
  8453: "ethereum",
  42161: "ethereum",
  43114: "avalanche-2",
  11155111: "ethereum",
  80001: "matic-network",
  80002: "matic-network",
  43113: "avalanche-2",
};

const DEFAULT_RPC_URL_BY_CHAIN_ID: Record<number, string> = {
  1: "https://ethereum-rpc.publicnode.com",
  11155111: "https://ethereum-sepolia-rpc.publicnode.com",
  10: "https://mainnet.optimism.io",
  56: "https://bsc-dataseed.binance.org",
  97: "https://data-seed-prebsc-1-s1.binance.org:8545",
  137: "https://polygon-rpc.com",
  80001: "https://rpc.ankr.com/polygon_mumbai",
  80002: "https://rpc-amoy.polygon.technology",
  8453: "https://mainnet.base.org",
  42161: "https://arb1.arbitrum.io/rpc",
  43114: "https://api.avax.network/ext/bc/C/rpc",
  43113: "https://api.avax-test.network/ext/bc/C/rpc",
};

const TOKEN_HINTS_BY_ADDRESS: Record<string, { symbol: string; decimals: number; coingeckoId?: string }> = {
  "0x514910771af9ca656af840dff83e8264ecf986ca": { symbol: "LINK", decimals: 18, coingeckoId: "chainlink" },
  "0x779877a7b0d9e8603169ddbd7836e478b4624789": { symbol: "LINK", decimals: 18, coingeckoId: "chainlink" },
};

function shortAddr(value?: string | null) {
  if (!value || !value.startsWith("0x") || value.length < 10) return value ?? "";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function normalizeTokenAddress(value?: string | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^0x0+$/i.test(raw)) return ethers.ZeroAddress;
  if (ethers.isAddress(raw)) return ethers.getAddress(raw);
  return raw;
}

function nativeSymbolForChain(chainId: number) {
  if (chainId === 137 || chainId === 80001 || chainId === 80002) return "POL";
  if (chainId === 56 || chainId === 97) return "BNB";
  if (chainId === 43114 || chainId === 43113) return "AVAX";
  return "ETH";
}

function parseChainId(value: string | undefined) {
  const parsed = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function cacheKey(chainId: number, token: string) {
  return `${chainId}:${token.toLowerCase()}`;
}

function coingeckoContractMetaCacheKey(platform: string, tokenAddress: string) {
  return `${platform}:${tokenAddress.toLowerCase()}`;
}

function rpcUrlForChain(chainId: number) {
  const envRpcUrl = String(process.env.NEXT_PUBLIC_RPC_URL ?? "").trim();
  if (envRpcUrl) return envRpcUrl;
  return DEFAULT_RPC_URL_BY_CHAIN_ID[chainId] ?? "";
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function chunkArray<T>(items: T[], chunkSize: number) {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
}

async function fetchJsonWithTimeout(url: string) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        accept: "application/json",
      },
    });
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchCoingeckoTokenPricesEurByAddress(platform: string, addresses: string[]) {
  const priceByAddress = new Map<string, number>();
  for (const chunk of chunkArray(addresses, 70)) {
    const url = `${COINGECKO_BASE_URL}/simple/token_price/${encodeURIComponent(platform)}?contract_addresses=${encodeURIComponent(
      chunk.join(",")
    )}&vs_currencies=eur`;
    const payload = await fetchJsonWithTimeout(url);
    if (!payload || typeof payload !== "object") continue;

    for (const [address, rawQuote] of Object.entries(payload as Record<string, unknown>)) {
      if (!rawQuote || typeof rawQuote !== "object") continue;
      const eur = toFiniteNumber((rawQuote as Record<string, unknown>).eur);
      if (eur != null && eur > 0) {
        priceByAddress.set(String(address).toLowerCase(), eur);
      }
    }
  }
  return priceByAddress;
}

async function fetchCoingeckoTokenPricesEurById(coinIds: string[]) {
  const priceById = new Map<string, number>();
  for (const chunk of chunkArray(coinIds, 80)) {
    const url = `${COINGECKO_BASE_URL}/simple/price?ids=${encodeURIComponent(chunk.join(","))}&vs_currencies=eur`;
    const payload = await fetchJsonWithTimeout(url);
    if (!payload || typeof payload !== "object") continue;

    for (const [coinId, rawQuote] of Object.entries(payload as Record<string, unknown>)) {
      if (!rawQuote || typeof rawQuote !== "object") continue;
      const eur = toFiniteNumber((rawQuote as Record<string, unknown>).eur);
      if (eur != null && eur > 0) {
        priceById.set(coinId, eur);
      }
    }
  }
  return priceById;
}

async function fetchCoingeckoContractMeta(platform: string, tokenAddress: string): Promise<CoingeckoContractMeta | null> {
  const cacheKeyValue = coingeckoContractMetaCacheKey(platform, tokenAddress);
  const now = Date.now();
  const cached = coingeckoContractMetaCache.get(cacheKeyValue);
  if (cached && now - cached.cachedAt <= COINGECKO_CONTRACT_META_CACHE_TTL_MS) {
    return cached.meta;
  }

  const url = `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(platform)}/contract/${encodeURIComponent(tokenAddress)}`;
  const payload = await fetchJsonWithTimeout(url);
  if (!payload || typeof payload !== "object") {
    coingeckoContractMetaCache.set(cacheKeyValue, { meta: null, cachedAt: now });
    return null;
  }

  const payloadObj = payload as Record<string, unknown>;
  const symbolRaw = String(payloadObj.symbol ?? "").trim();
  const detailPlatformsRaw = payloadObj.detail_platforms;

  let decimals: number | undefined;
  if (detailPlatformsRaw && typeof detailPlatformsRaw === "object") {
    const platformDetails = (detailPlatformsRaw as Record<string, unknown>)[platform];
    if (platformDetails && typeof platformDetails === "object") {
      const decimalValue = toFiniteNumber((platformDetails as Record<string, unknown>).decimal_place);
      if (decimalValue != null && decimalValue >= 0) {
        decimals = decimalValue;
      }
    }
  }

  const meta: CoingeckoContractMeta | null =
    symbolRaw.length > 0 || decimals != null
      ? { symbol: symbolRaw.length > 0 ? symbolRaw.toUpperCase() : undefined, decimals }
      : null;

  coingeckoContractMetaCache.set(cacheKeyValue, { meta, cachedAt: now });
  return meta;
}

async function resolveTokenMeta(token: string, chainId: number, provider: ethers.JsonRpcProvider | null): Promise<TokenMeta> {
  if (token === ethers.ZeroAddress) {
    return { symbol: nativeSymbolForChain(chainId), decimals: 18 };
  }

  if (!ethers.isAddress(token)) {
    return { symbol: shortAddr(token) || "UNKNOWN", decimals: 18 };
  }

  const tokenHint = TOKEN_HINTS_BY_ADDRESS[token.toLowerCase()];

  if (!provider) {
    const platform = COINGECKO_PLATFORM_BY_CHAIN_ID[chainId] ?? null;
    if (platform) {
      const coingeckoMeta = await fetchCoingeckoContractMeta(platform, token.toLowerCase());
      if (coingeckoMeta?.symbol) {
        return {
          symbol: coingeckoMeta.symbol,
          decimals: coingeckoMeta.decimals ?? tokenHint?.decimals ?? 18,
        };
      }
    }

    if (tokenHint?.symbol) {
      return { symbol: tokenHint.symbol, decimals: tokenHint.decimals };
    }

    return { symbol: shortAddr(token), decimals: 18 };
  }

  try {
    const contract = new ethers.Contract(token, ERC20_META_ABI, provider);
    const [symbolRaw, decimalsRaw] = await Promise.all([contract.symbol(), contract.decimals()]);
    const symbol = String(symbolRaw ?? "").trim();
    const decimals = Number(decimalsRaw);
    return {
      symbol: symbol || shortAddr(token),
      decimals: Number.isFinite(decimals) ? decimals : 18,
    };
  } catch {
    if (tokenHint?.symbol) {
      return { symbol: tokenHint.symbol, decimals: tokenHint.decimals };
    }

    const platform = COINGECKO_PLATFORM_BY_CHAIN_ID[chainId] ?? null;
    if (platform) {
      const coingeckoMeta = await fetchCoingeckoContractMeta(platform, token.toLowerCase());
      if (coingeckoMeta?.symbol) {
        return {
          symbol: coingeckoMeta.symbol,
          decimals: coingeckoMeta.decimals ?? tokenHint?.decimals ?? 18,
        };
      }
    }

    return { symbol: shortAddr(token), decimals: 18 };
  }
}

async function resolveTokenMetaMap(tokens: string[], chainId: number, provider: ethers.JsonRpcProvider | null) {
  const now = Date.now();
  const metaByToken = new Map<string, TokenMeta>();

  const toResolve = tokens.filter((token) => {
    const cached = tokenMetaCache.get(cacheKey(chainId, token));
    if (!cached || now - cached.cachedAt > TOKEN_META_CACHE_TTL_MS) {
      return true;
    }
    metaByToken.set(token, { symbol: cached.symbol, decimals: cached.decimals });
    return false;
  });

  if (toResolve.length === 0) return metaByToken;

  const resolved = await Promise.all(toResolve.map((token) => resolveTokenMeta(token, chainId, provider)));
  for (const [index, token] of toResolve.entries()) {
    const meta = resolved[index];
    tokenMetaCache.set(cacheKey(chainId, token), { ...meta, cachedAt: now });
    metaByToken.set(token, meta);
  }

  return metaByToken;
}

async function resolveTokenPriceEurMap(tokens: string[], chainId: number, metaByToken: Map<string, TokenMeta>) {
  const now = Date.now();
  const tokenPriceMap = new Map<string, number | null>();
  const unresolvedTokens = tokens.filter((token) => {
    const cached = tokenPriceEurCache.get(cacheKey(chainId, token));
    if (!cached || now - cached.cachedAt > TOKEN_PRICE_CACHE_TTL_MS) {
      return true;
    }
    tokenPriceMap.set(token, cached.eur);
    return false;
  });

  if (unresolvedTokens.length === 0) return tokenPriceMap;

  const platform = COINGECKO_PLATFORM_BY_CHAIN_ID[chainId] ?? null;
  const nativeCoinId = COINGECKO_NATIVE_ID_BY_CHAIN_ID[chainId] ?? null;

  const erc20Tokens = unresolvedTokens.filter((token) => token !== ethers.ZeroAddress && ethers.isAddress(token));
  const addressQuotes = platform && erc20Tokens.length > 0
    ? await fetchCoingeckoTokenPricesEurByAddress(platform, erc20Tokens.map((token) => token.toLowerCase()))
    : new Map<string, number>();

  const fallbackCoinIdByToken = new Map<string, string>();
  const fallbackCoinIds = new Set<string>();

  for (const token of unresolvedTokens) {
    if (token === ethers.ZeroAddress) {
      if (nativeCoinId) {
        fallbackCoinIdByToken.set(token, nativeCoinId);
        fallbackCoinIds.add(nativeCoinId);
      }
      continue;
    }

    if (ethers.isAddress(token) && addressQuotes.has(token.toLowerCase())) continue;

    const tokenHint = TOKEN_HINTS_BY_ADDRESS[token.toLowerCase()];
    const symbol = String(metaByToken.get(token)?.symbol ?? "").trim().toUpperCase();
    const fallbackCoinId = tokenHint?.coingeckoId ?? SYMBOL_TO_COINGECKO_ID[symbol];
    if (!fallbackCoinId) continue;

    fallbackCoinIdByToken.set(token, fallbackCoinId);
    fallbackCoinIds.add(fallbackCoinId);
  }

  const fallbackQuotes = fallbackCoinIds.size > 0
    ? await fetchCoingeckoTokenPricesEurById(Array.from(fallbackCoinIds))
    : new Map<string, number>();

  for (const token of unresolvedTokens) {
    let eur: number | null = null;

    if (token !== ethers.ZeroAddress && ethers.isAddress(token)) {
      const byAddress = addressQuotes.get(token.toLowerCase());
      if (byAddress != null && byAddress > 0) {
        eur = byAddress;
      }
    }

    if (eur == null) {
      const coinId = fallbackCoinIdByToken.get(token);
      const byCoinId = coinId ? fallbackQuotes.get(coinId) : null;
      if (byCoinId != null && byCoinId > 0) {
        eur = byCoinId;
      }
    }

    tokenPriceEurCache.set(cacheKey(chainId, token), { eur, cachedAt: now });
    tokenPriceMap.set(token, eur);
  }

  return tokenPriceMap;
}

function computeAmountPerUnitEur(amountPerUnit: string | undefined, decimals: number, tokenPriceEur: number | null) {
  if (tokenPriceEur == null || tokenPriceEur <= 0) return null;

  const raw = String(amountPerUnit ?? "").trim();
  if (!/^\d+$/.test(raw)) return null;

  try {
    const amountFloat = Number(ethers.formatUnits(BigInt(raw), decimals));
    if (!Number.isFinite(amountFloat) || amountFloat < 0) return null;

    const totalEur = amountFloat * tokenPriceEur;
    if (!Number.isFinite(totalEur) || totalEur < 0) return null;

    return totalEur;
  } catch {
    return null;
  }
}

async function enrichServiceItems(items: ServiceItem[]) {
  const chainId = parseChainId(process.env.NEXT_PUBLIC_CHAIN_ID);
  const rpcUrl = rpcUrlForChain(chainId);
  const provider = rpcUrl ? new ethers.JsonRpcProvider(rpcUrl) : null;

  const uniqueTokens = new Set<string>();
  for (const item of items) {
    for (const row of item.pricing ?? []) {
      const token = normalizeTokenAddress(row.paymentToken);
      if (token) uniqueTokens.add(token);
    }
  }

  const tokenList = Array.from(uniqueTokens);
  if (tokenList.length === 0) return items;

  const tokenMetaMap = await resolveTokenMetaMap(tokenList, chainId, provider);
  const tokenPriceMap = await resolveTokenPriceEurMap(tokenList, chainId, tokenMetaMap);

  return items.map((item) => {
    const pricing = Array.isArray(item.pricing) ? item.pricing : [];
    const enrichedPricing = pricing.map((row) => {
      const token = normalizeTokenAddress(row.paymentToken);
      if (!token) return row;

      const tokenMeta = tokenMetaMap.get(token);
      const symbol =
        tokenMeta?.symbol ??
        (token === ethers.ZeroAddress ? nativeSymbolForChain(chainId) : ethers.isAddress(token) ? shortAddr(token) : "UNKNOWN");
      const decimals = tokenMeta?.decimals ?? 18;
      const tokenPriceEur = tokenPriceMap.get(token) ?? null;
      const amountPerUnitEur = computeAmountPerUnitEur(row.amountPerUnit, decimals, tokenPriceEur);

      return {
        ...row,
        tokenSymbol: symbol,
        tokenDecimals: decimals,
        tokenPriceEur,
        amountPerUnitEur,
      };
    });

    return {
      ...item,
      pricing: enrichedPricing,
    };
  });
}

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const qs = url.search; // includes ?serviceType=...
  const backendRes = await callBackend(req, `/api/services${qs}`, { method: "GET" });

  const data = (await backendRes.json().catch(() => ({}))) as ServicesResponseBody;
  if (!backendRes.ok || !Array.isArray(data.items) || data.items.length === 0) {
    return NextResponse.json(data, { status: backendRes.status });
  }

  const enrichedItems = await enrichServiceItems(data.items);
  return NextResponse.json({ ...data, items: enrichedItems }, { status: backendRes.status });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;

  async function postWithToken(token?: string | null) {
    const headers = new Headers({ "content-type": "application/json" });
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
      headers.set("x-access-token", token);
    }

    return callBackend(req, "/api/services", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  if (!accessToken) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) accessToken = refreshedAccessToken;
    }
  }

  let backendRes = await postWithToken(accessToken);
  if ((backendRes.status === 401 || backendRes.status === 403) && !refreshRes) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) {
        accessToken = refreshedAccessToken;
        backendRes = await postWithToken(accessToken);
      }
    }
  }

  const data = (await backendRes.json().catch(() => ({}))) as Record<string, unknown>;
  const res = NextResponse.json(data, { status: backendRes.status });

  if (refreshRes) {
    forwardSetCookies(refreshRes, res);
  }
  forwardSetCookies(backendRes, res);

  if (accessToken) {
    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 15,
    });
  }

  if (backendRes.ok) {
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return res;
}
