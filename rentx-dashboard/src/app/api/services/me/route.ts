import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

export const runtime = "nodejs";

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

export async function GET(req: Request) {
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;

  async function getWithToken(token?: string | null) {
    const headers = new Headers();
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
      headers.set("x-access-token", token);
    }

    return callBackend(req, "/api/services/me", {
      method: "GET",
      headers,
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

  let backendRes = await getWithToken(accessToken);
  if ((backendRes.status === 401 || backendRes.status === 403) && !refreshRes) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) {
        accessToken = refreshedAccessToken;
        backendRes = await getWithToken(accessToken);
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
