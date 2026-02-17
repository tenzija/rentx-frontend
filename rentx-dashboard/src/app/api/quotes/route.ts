import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  const backendRes = await callBackend(req, "/api/quotes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await backendRes.json().catch(() => ({} as any));

  return NextResponse.json(
    backendRes.ok ? { ok: true, ...data } : { ok: false, error: data?.error ?? "Quote failed", details: data?.details ?? null },
    { status: backendRes.status }
  );
}
