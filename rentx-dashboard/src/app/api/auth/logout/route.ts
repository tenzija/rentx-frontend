import { NextResponse } from "next/server";
import { ACCESS_COOKIE, SESSION_COOKIE, USER_PROFILE_COOKIE } from "@/lib/auth";
import { callBackend, forwardSetCookies } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let backendRes: Response | null = null;

  // optional: also logout backend session
  try {
    backendRes = await callBackend(req, "/api/auth/logout", { method: "POST" });
  } catch {}

  const res = NextResponse.json({ ok: true });
  if (backendRes) forwardSetCookies(backendRes, res);

  // Explicitly clear frontend-managed auth cookies and common backend token cookies.
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(USER_PROFILE_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  res.cookies.set("refresh_token", "", { path: "/", maxAge: 0 });
  res.cookies.set("access_token", "", { path: "/", maxAge: 0 });

  return res;
}
