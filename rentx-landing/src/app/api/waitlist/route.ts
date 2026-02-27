import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String((body as { email?: unknown })?.email ?? "")
    .trim()
    .toLowerCase();

  if (!email) {
    return NextResponse.json(
      { ok: false, error: "Email is required" },
      { status: 400 }
    );
  }

  const backendRes = await callBackend(req, "/api/waitlist/join", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data = (await backendRes.json().catch(() => null)) as
    | { error?: string; details?: unknown; alreadyJoined?: boolean }
    | null;

  if (!backendRes.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: data?.error ?? "Could not join waitlist",
        details: data?.details ?? null,
      },
      { status: backendRes.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      alreadyJoined: Boolean(data?.alreadyJoined),
    },
    { status: backendRes.status }
  );
}
