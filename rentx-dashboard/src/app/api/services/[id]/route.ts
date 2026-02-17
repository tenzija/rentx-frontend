import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, { method: "GET" });

  const data = await backendRes.json().catch(() => ({} as any));
  return NextResponse.json(data, { status: backendRes.status });
}
