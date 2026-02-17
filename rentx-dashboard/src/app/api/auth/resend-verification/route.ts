import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim();

  if (!email) {
    return NextResponse.json({ ok: false, error: "Missing email" }, { status: 400 });
  }

  const backendRes = await callBackend(req, "/api/auth/resend-verification", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data = await backendRes.json().catch(() => ({} as any));

  if (backendRes.ok) return NextResponse.json({ ok: true }, { status: 200 });

  return NextResponse.json(
    { ok: false, error: data?.error ?? "Failed to resend verification" },
    { status: backendRes.status }
  );
}
