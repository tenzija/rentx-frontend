import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const qs = url.search; // includes ?serviceType=...
  const backendRes = await callBackend(req, `/api/services${qs}`, { method: "GET" });

  const data = await backendRes.json().catch(() => ({} as any));
  return NextResponse.json(data, { status: backendRes.status });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (!access) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const backendRes = await callBackend(req, "/api/services", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${access}`,
    },
    body: JSON.stringify(body),
  });

  const data = await backendRes.json().catch(() => ({} as any));
  return NextResponse.json(data, { status: backendRes.status });
}
