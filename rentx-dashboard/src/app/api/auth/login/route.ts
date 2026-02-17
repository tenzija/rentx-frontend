import { NextResponse } from "next/server";
import { SESSION_COOKIE, ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, forwardSetCookies, cookieSecureFlag } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim();
  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "Missing email or password" }, { status: 400 });
  }

  const backendRes = await callBackend(req, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await backendRes.json().catch(() => ({} as any));

  const res = NextResponse.json(
    backendRes.ok
      ? { ok: true, user: data.user ?? null }
      : { ok: false, error: data?.error ?? "Login failed" },
    { status: backendRes.status }
  );

  // forward backend refresh_token cookie
  forwardSetCookies(backendRes, res);

  if (backendRes.ok) {
    // session cookie for your existing middleware/SSR checks
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    // store access token server-only (httpOnly) for proxying auth-required backend endpoints
    if (typeof data?.accessToken === "string" && data.accessToken.length > 10) {
      res.cookies.set(ACCESS_COOKIE, data.accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 15, // 15 min (matches typical access TTL)
      });
    }
  }

  return res;
}
