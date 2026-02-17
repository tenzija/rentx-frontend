import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  // optional: also logout backend session
  try {
    await callBackend(req, "/api/auth/logout", { method: "POST" });
  } catch {}

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
