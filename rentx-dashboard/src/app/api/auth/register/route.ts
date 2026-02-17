import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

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

  const res = NextResponse.json({ ok: true, user: data?.user ?? null });

  const isProd = process.env.NODE_ENV === "production";
  res.cookies.set(SESSION_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,     // ✅ critical
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
