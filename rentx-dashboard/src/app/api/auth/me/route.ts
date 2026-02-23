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
import { callBackend, forwardSetCookies, cookieSecureFlag } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  // We treat /me as "try refresh; if it works => authed"
  const backendRes = await callBackend(req, "/api/auth/refresh", {
    method: "POST",
  });

  const data = await backendRes.json().catch(() => ({} as any));

  const cookieStore = await cookies();
  const cachedUser = deserializeAuthUserProfileCookie(cookieStore.get(USER_PROFILE_COOKIE)?.value ?? null);
  const user = sanitizeAuthUserProfile(data?.user) ?? cachedUser;

  const res = NextResponse.json(
    backendRes.ok
      ? { authed: true, user }
      : { authed: false, user: null },
    { status: 200 }
  );

  forwardSetCookies(backendRes, res);

  if (backendRes.ok) {
    res.cookies.set(SESSION_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    if (typeof data?.accessToken === "string" && data.accessToken.length > 10) {
      res.cookies.set(ACCESS_COOKIE, data.accessToken, {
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
