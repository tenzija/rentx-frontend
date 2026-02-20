import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

type Params = { params: Promise<{ offchainRef: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const { offchainRef } = await params;

  const backendRes = await callBackend(req, `/api/quotes/offchain/${encodeURIComponent(offchainRef)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: await req.text(),
  });

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}
