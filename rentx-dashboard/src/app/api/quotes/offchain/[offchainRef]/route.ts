import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

type Params = { params: Promise<{ offchainRef: string }> };

export const runtime = "nodejs";

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

export async function PATCH(req: Request, { params }: Params) {
  const { offchainRef } = await params;
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;
  const rawCookie = req.headers.get("cookie") ?? "";
  const requestBody = await req.text();

  async function patchWithToken(token?: string | null) {
    const headers: HeadersInit = { "content-type": "application/json" };
    if (token) {
      headers.authorization = `Bearer ${token}`;
      headers["x-access-token"] = token;
    }

    if (rawCookie) {
      headers.cookie = token
        ? `${rawCookie}; ${ACCESS_COOKIE}=${encodeURIComponent(token)}; access_token=${encodeURIComponent(token)}`
        : rawCookie;
    }

    return callBackend(req, `/api/quotes/offchain/${encodeURIComponent(offchainRef)}`, {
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

  const data = await backendRes.json().catch(() => ({}));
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

  return res;
}
