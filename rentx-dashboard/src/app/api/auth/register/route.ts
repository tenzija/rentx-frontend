import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  SESSION_COOKIE,
  USER_PROFILE_COOKIE,
  sanitizeAuthUserProfile,
  serializeAuthUserProfileCookie,
} from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

export const runtime = "nodejs";

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim();
  const password = body?.password ? String(body.password) : undefined;

  if (!email) return NextResponse.json({ ok: false, error: "Missing email" }, { status: 400 });

  const backendRes = await callBackend(req, "/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, ...(password ? { password } : {}) }),
  });

  const data = await backendRes.json().catch(() => ({} as any));
  if (!backendRes.ok) {
    return NextResponse.json(
      { ok: false, error: data?.error ?? "Register failed" },
      { status: backendRes.status }
    );
  }

  const user = sanitizeAuthUserProfile(data?.user);
  const res = NextResponse.json({ ok: true, user });
  const accessToken =
    resolveAccessToken(data?.accessToken) ?? resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));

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

  if (accessToken) {
    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 15,
    });
  }

  forwardSetCookies(backendRes, res);

  return res;
}
