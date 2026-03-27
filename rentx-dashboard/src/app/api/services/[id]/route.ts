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

async function refreshAccessToken(req: Request) {
  const refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
  const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
  const accessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
  return { refreshRes, accessToken };
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, { method: "GET" });

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;

  async function patchWithToken(token?: string | null) {
    const headers = new Headers({ "content-type": "application/json" });
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
      headers.set("x-access-token", token);
    }

    const requestInit: RequestInit = {
      headers,
      body: JSON.stringify(body),
    };

    let backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
      method: "PATCH",
      ...requestInit,
    });

    if (backendRes.status === 405) {
      backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
        method: "PUT",
        ...requestInit,
      });
    }

    return backendRes;
  }

  if (!accessToken) {
    const refreshed = await refreshAccessToken(req);
    refreshRes = refreshed.refreshRes;
    if (refreshed.accessToken) accessToken = refreshed.accessToken;
  }

  let backendRes = await patchWithToken(accessToken);
  if ((backendRes.status === 401 || backendRes.status === 403) && !refreshRes) {
    const refreshed = await refreshAccessToken(req);
    refreshRes = refreshed.refreshRes;
    if (refreshed.accessToken) {
      accessToken = refreshed.accessToken;
      backendRes = await patchWithToken(accessToken);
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

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;

  async function deleteWithToken(token?: string | null) {
    const headers = new Headers();
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
      headers.set("x-access-token", token);
    }

    return callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers,
    });
  }

  if (!accessToken) {
    const refreshed = await refreshAccessToken(req);
    refreshRes = refreshed.refreshRes;
    if (refreshed.accessToken) accessToken = refreshed.accessToken;
  }

  let backendRes = await deleteWithToken(accessToken);
  if ((backendRes.status === 401 || backendRes.status === 403) && !refreshRes) {
    const refreshed = await refreshAccessToken(req);
    refreshRes = refreshed.refreshRes;
    if (refreshed.accessToken) {
      accessToken = refreshed.accessToken;
      backendRes = await deleteWithToken(accessToken);
    }
  }

  if (backendRes.status === 204) {
    const res = new NextResponse(null, { status: 204 });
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
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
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
