import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (!access) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const backendRes = await callBackend(req, "/api/services/me", {
    method: "GET",
    headers: {
      authorization: `Bearer ${access}`,
    },
  });

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}
