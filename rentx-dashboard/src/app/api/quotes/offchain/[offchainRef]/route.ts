import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

type Params = { params: Promise<{ offchainRef: string }> };

export const runtime = "nodejs";

export async function PATCH(req: Request, { params }: Params) {
  const { offchainRef } = await params;
  const accessToken = (await cookies()).get(ACCESS_COOKIE)?.value;

  const headers: HeadersInit = { "content-type": "application/json" };
  if (accessToken) {
    headers.authorization = `Bearer ${accessToken}`;
  }

  const backendRes = await callBackend(req, `/api/quotes/offchain/${encodeURIComponent(offchainRef)}`, {
    method: "PATCH",
    headers,
    body: await req.text(),
  });

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}
