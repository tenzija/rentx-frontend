import { NextResponse } from "next/server";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

type Params = { params: Promise<{ offchainRef: string }> };

function getCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";");
  for (const entry of cookies) {
    const [k, ...rest] = entry.trim().split("=");
    if (k !== name) continue;
    return decodeURIComponent(rest.join("="));
  }

  return null;
}

export async function PATCH(req: Request, { params }: Params) {
  const { offchainRef } = await params;
  const accessToken = getCookieValue(req.headers.get("cookie"), ACCESS_COOKIE);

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
