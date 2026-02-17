import { NextResponse } from "next/server";
import { SESSION_COOKIE, ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, forwardSetCookies, cookieSecureFlag } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // revoke refresh token on backend (if present)
  const backendRes = await callBackend(req, "/api/auth/logout", { method: "POST" });

  const res = NextResponse.json({ ok: true });

  // forward backend clear-cookie (if backend sets it)
  forwardSetCookies(backendRes, res);

  // clear frontend session + access token
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0, secure: cookieSecureFlag() });
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0, secure: cookieSecureFlag() });

  // also clear backend cookie name on this domain (belt & suspenders)
  res.cookies.set("refresh_token", "", { path: "/api/auth", maxAge: 0, secure: cookieSecureFlag() });

  return res;
}
