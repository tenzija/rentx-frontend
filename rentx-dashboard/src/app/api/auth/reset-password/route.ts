import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));

  const email = String(body?.email ?? "").trim();
  const token = String(body?.token ?? "").trim();

  // accept either "newPassword" or "password" from client
  const newPassword = String(body?.newPassword ?? body?.password ?? "");

  if (!email || !token || !newPassword) {
    return NextResponse.json(
      { ok: false, error: "Missing email, token, or new password" },
      { status: 400 }
    );
  }

  const backendRes = await callBackend(req, "/api/auth/reset-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, token, newPassword }),
  });

  const data = await backendRes.json().catch(() => ({} as any));

  if (backendRes.ok) return NextResponse.json({ ok: true }, { status: 200 });

  return NextResponse.json(
    { ok: false, error: data?.error ?? "Failed to reset password" },
    { status: backendRes.status }
  );
}
