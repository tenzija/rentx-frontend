import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  ACCESS_COOKIE,
  USER_PROFILE_COOKIE,
  deserializeAuthUserProfileCookie,
  sanitizeAuthUserProfile,
  serializeAuthUserProfileCookie,
} from "@/lib/auth";
import { callBackend, forwardSetCookies, cookieSecureFlag, extractSetCookieValue } from "@/lib/backend-server";

export const runtime = "nodejs";

type PatchProfileErrorPayload = {
  error?: unknown;
  message?: unknown;
  errmsg?: unknown;
  code?: unknown;
  keyPattern?: unknown;
  keyValue?: unknown;
};

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  return value as Record<string, unknown>;
}

function hasWalletAddressField(value: unknown) {
  const record = asRecord(value);
  return Boolean(record && "wallet_address" in record);
}

function parseRequestedWalletAddress(requestBody: string) {
  try {
    const parsed = JSON.parse(requestBody) as unknown;
    const record = asRecord(parsed);
    const raw = record?.wallet_address;
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

function extractPatchProfileErrorMessage(
  status: number,
  data: PatchProfileErrorPayload,
  requestedWalletAddress: string | null
) {
  const errorText = typeof data.error === "string" ? data.error : "";
  const messageText = typeof data.message === "string" ? data.message : "";
  const errMsgText = typeof data.errmsg === "string" ? data.errmsg : "";
  const code = typeof data.code === "number" ? data.code : Number.NaN;
  const keyPatternHasWallet = hasWalletAddressField(data.keyPattern);
  const keyValueHasWallet = hasWalletAddressField(data.keyValue);
  const combined = `${errorText} ${messageText} ${errMsgText}`.toLowerCase();
  const duplicateWallet =
    code === 11000 ||
    keyPatternHasWallet ||
    keyValueHasWallet ||
    combined.includes("duplicate key") ||
    combined.includes("e11000") ||
    combined.includes("wallet_address");

  if (duplicateWallet && requestedWalletAddress) {
    return `Wallet ${requestedWalletAddress} is already linked to another account.`;
  }
  if (duplicateWallet) {
    return "This wallet address is already linked to another account.";
  }

  const primaryError = errorText || messageText || errMsgText;
  if (
    status >= 500 &&
    requestedWalletAddress &&
    (primaryError.toLowerCase() === "internalservererror" || !primaryError)
  ) {
    return `Could not link wallet ${requestedWalletAddress}. It may already be linked to another account.`;
  }

  return primaryError || "Failed to update profile";
}

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const cachedUser = deserializeAuthUserProfileCookie(cookieStore.get(USER_PROFILE_COOKIE)?.value ?? null);
  const hasSessionMarker = cookieStore.get(SESSION_COOKIE)?.value === "1";
  const rawCookie = req.headers.get("cookie") ?? "";

  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);

  // Primary check: try refresh.
  const refreshRes = await callBackend(req, "/api/auth/refresh", {
    method: "POST",
  });
  const refreshData = await refreshRes.json().catch(() => ({} as { user?: unknown; accessToken?: unknown }));

  const refreshedAccessToken = resolveAccessToken(refreshData?.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
  if (refreshedAccessToken) {
    accessToken = refreshedAccessToken;
  }

  let authed = refreshRes.ok;
  let user = sanitizeAuthUserProfile(refreshData?.user) ?? cachedUser;
  let accessCheckRes: Response | null = null;

  // Fallback check: if refresh fails but we have an access token cookie,
  // validate the session through /api/auth/me using that token.
  if (!authed && accessToken) {
    const headers: HeadersInit = {
      authorization: `Bearer ${accessToken}`,
      "x-access-token": accessToken,
    };

    if (rawCookie) {
      headers.cookie = `${rawCookie}; ${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; access_token=${encodeURIComponent(accessToken)}`;
    }

    accessCheckRes = await callBackend(req, "/api/auth/me", {
      method: "GET",
      headers,
    });

    const accessCheckData = await accessCheckRes.json().catch(() => ({} as { user?: unknown; accessToken?: unknown }));
    if (accessCheckRes.ok) {
      authed = true;
      user = sanitizeAuthUserProfile(accessCheckData?.user) ?? user;
      const accessCheckToken =
        resolveAccessToken(accessCheckData?.accessToken) ?? resolveAccessTokenFromResponse(accessCheckRes);
      if (accessCheckToken) {
        accessToken = accessCheckToken;
      }
    }
  }

  // Resilience fallback: if backend checks fail transiently but local auth markers
  // are still present, avoid forcing an immediate UI logout.
  // Protected API routes still enforce auth server-side.
  if (!authed && hasSessionMarker && accessToken && cachedUser) {
    authed = true;
    user = cachedUser;
  }

  const res = NextResponse.json(authed ? { authed: true, user } : { authed: false, user: null }, { status: 200 });

  forwardSetCookies(refreshRes, res);
  if (accessCheckRes) {
    forwardSetCookies(accessCheckRes, res);
  }

  if (authed) {
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    if (accessToken) {
      res.cookies.set(ACCESS_COOKIE, accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 15,
      });
    }

    if (user) {
      res.cookies.set(USER_PROFILE_COOKIE, serializeAuthUserProfileCookie(user), {
        httpOnly: false,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
  } else {
    // Do not eagerly clear local auth cookies on a single refresh failure.
    // This avoids forced logouts from transient backend/RPC/network issues.
  }

  return res;
}

export async function PATCH(req: Request) {
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;
  const requestBody = await req.text();
  const requestedWalletAddress = parseRequestedWalletAddress(requestBody);

  async function patchWithToken(token?: string | null) {
    const headers: HeadersInit = { "content-type": "application/json" };
    if (token) {
      headers.authorization = `Bearer ${token}`;
      headers["x-access-token"] = token;
    }

    return callBackend(req, "/api/auth/me", {
      method: "PATCH",
      headers,
      body: requestBody,
    });
  }

  if (!accessToken) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) {
        accessToken = refreshedAccessToken;
      }
    }
  }

  let backendRes = await patchWithToken(accessToken);
  if ((backendRes.status === 401 || backendRes.status === 403) && !refreshRes) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) {
        accessToken = refreshedAccessToken;
        backendRes = await patchWithToken(accessToken);
      }
    }
  }

  const data = await backendRes.json().catch(() => ({} as { user?: unknown } & PatchProfileErrorPayload));
  const user = sanitizeAuthUserProfile(data?.user);
  const errorMessage = extractPatchProfileErrorMessage(backendRes.status, data, requestedWalletAddress);
  const res = NextResponse.json(
    backendRes.ok
      ? { ok: true, user }
      : { ok: false, error: errorMessage },
    { status: backendRes.status }
  );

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

    if (user) {
      res.cookies.set(USER_PROFILE_COOKIE, serializeAuthUserProfileCookie(user), {
        httpOnly: false,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
  }

  return res;
}
