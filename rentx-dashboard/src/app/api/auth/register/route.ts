import { NextResponse } from "next/server";
import { SESSION_COOKIE, ACCESS_COOKIE } from "@/lib/auth";
import { callBackend, forwardSetCookies, cookieSecureFlag } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim();
  const password = String(body?.password ?? "");
  const role = body?.role === "CLIENT" ? "CLIENT" : "CUSTOMER";

  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "Missing email or password" }, { status: 400 });
  }

  // 1) Register on backend
  const regRes = await callBackend(req, "/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password, role }),
  });

  const regData = await regRes.json().catch(() => ({} as any));
  if (!regRes.ok) {
    return NextResponse.json(
      { ok: false, error: regData?.error ?? "Register failed" },
      { status: regRes.status }
    );
  }

  // 2) Auto-login to keep the same UX as your demo
  const loginRes = await callBackend(req, "/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const loginData = await loginRes.json().catch(() => ({} as any));

  const res = NextResponse.json(
    loginRes.ok
      ? { ok: true, user: loginData.user ?? null }
      : { ok: false, error: loginData?.error ?? "Registered but login failed" },
    { status: loginRes.status }
  );

  forwardSetCookies(loginRes, res);

  if (loginRes.ok) {
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    if (typeof loginData?.accessToken === "string" && loginData.accessToken.length > 10) {
      res.cookies.set(ACCESS_COOKIE, loginData.accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 15,
      });
    }
  }

  return res;
}
