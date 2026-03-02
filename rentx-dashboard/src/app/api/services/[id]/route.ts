import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, { method: "GET" });

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (!access) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const requestInit: RequestInit = {
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${access}`,
    },
    body: JSON.stringify(body),
  };

  let backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
    method: "PATCH",
    ...requestInit,
  });

  if (backendRes.status === 405) {
    backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
      method: "PUT",
      ...requestInit,
    });
  }

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (!access) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const backendRes = await callBackend(req, `/api/services/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${access}`,
    },
  });

  if (backendRes.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const data = await backendRes.json().catch(() => ({}));
  return NextResponse.json(data, { status: backendRes.status });
}
