import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, forwardSetCookies } from "@/lib/backend-server";

type Params = { params: Promise<{ offchainRef: string }> };

export const runtime = "nodejs";

export async function PATCH(req: Request, { params }: Params) {
  const { offchainRef } = await params;
  let accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;
  let refreshRes: Response | null = null;

  if (!accessToken) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: string };
      if (typeof refreshData.accessToken === "string" && refreshData.accessToken.length > 10) {
        accessToken = refreshData.accessToken;
      }
    }
  }

  const headers: HeadersInit = { "content-type": "application/json" };
  if (accessToken) {
    headers.authorization = `Bearer ${accessToken}`;
  }

  const backendRes = await callBackend(req, `/api/quotes/offchain/${encodeURIComponent(offchainRef)}`, {
    method: "PATCH",
    headers,
    body: await req.text(),
  });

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
