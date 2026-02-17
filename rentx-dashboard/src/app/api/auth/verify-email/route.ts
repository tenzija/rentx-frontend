import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body?.token ?? "").trim();

  if (!token) {
    return NextResponse.json({ ok: false, error: "Missing token" }, { status: 400 });
  }

  const backendRes = await callBackend(req, "/api/auth/verify-email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
  });

  const data = await backendRes.json().catch(() => ({} as any));

  if (backendRes.ok) return NextResponse.json({ ok: true }, { status: 200 });

  return NextResponse.json(
    { ok: false, error: data?.error ?? "Failed to verify email" },
    { status: backendRes.status }
  );
}
