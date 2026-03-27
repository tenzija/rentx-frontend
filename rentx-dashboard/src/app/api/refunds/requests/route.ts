import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

export const runtime = "nodejs";

type RefundRequestCreateResponse = {
  error?: unknown;
  message?: unknown;
};

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

function getResponseErrorMessage(data: RefundRequestCreateResponse) {
  if (typeof data.error === "string" && data.error.trim()) return data.error;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  return "Failed to request refund";
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;
  const requestBody = await req.text();

  async function postWithToken(token?: string | null) {
    const headers: HeadersInit = { "content-type": "application/json" };
    if (token) {
      headers.authorization = `Bearer ${token}`;
      headers["x-access-token"] = token;
    }

    return callBackend(req, "/api/refunds/requests", {
      method: "POST",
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

  const data = (await backendRes.json().catch(() => ({}))) as RefundRequestCreateResponse & Record<string, unknown>;
  const res = NextResponse.json(
    backendRes.ok
      ? data
      : { ok: false, error: getResponseErrorMessage(data) },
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

  return res;
}
