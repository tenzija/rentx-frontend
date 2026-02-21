import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

type Params = { params: Promise<{ provider: string }> };

export async function GET(req: Request, { params }: Params) {
  const { provider } = await params;
  const backendRes = await callBackend(
    req,
    `/api/quotes/bookings/bought/provider/${encodeURIComponent(provider)}`,
    { method: "GET" }
  );

  const data: unknown = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}
