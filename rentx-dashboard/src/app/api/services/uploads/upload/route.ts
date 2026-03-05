import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE } from "@/lib/auth";
import { callBackend } from "@/lib/backend-server";

const ALLOWED_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const runtime = "nodejs";

type PresignPayload = {
  key?: string;
  uploadUrl?: string;
  method?: string;
  requiredHeaders?: Record<string, string>;
  error?: string;
};

export async function POST(req: Request) {
  const access = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!access) {
    return NextResponse.json({ ok: false, error: "Not authenticated" }, { status: 401 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
  }

  const contentType = String(file.type ?? "").trim().toLowerCase();
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    return NextResponse.json({ ok: false, error: "Unsupported image content type" }, { status: 400 });
  }

  const presignRes = await callBackend(req, "/api/services/uploads/presign", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${access}`,
    },
    body: JSON.stringify({ contentType }),
  });
  const presignData = (await presignRes.json().catch(() => ({}))) as PresignPayload;

  if (!presignRes.ok) {
    return NextResponse.json(
      { ok: false, error: String(presignData.error ?? "Failed to create upload URL") },
      { status: presignRes.status }
    );
  }

  const key = String(presignData.key ?? "").trim();
  const uploadUrl = String(presignData.uploadUrl ?? "").trim();
  if (!key || !uploadUrl) {
    return NextResponse.json({ ok: false, error: "Invalid upload URL from backend" }, { status: 502 });
  }

  const uploadHeaders = new Headers();
  for (const [headerKey, headerValue] of Object.entries(presignData.requiredHeaders ?? {})) {
    if (headerValue) uploadHeaders.set(headerKey, String(headerValue));
  }
  if (!uploadHeaders.has("Content-Type")) {
    uploadHeaders.set("Content-Type", contentType);
  }

  const uploadMethod = String(presignData.method ?? "PUT").toUpperCase();
  const uploadRes = await fetch(uploadUrl, {
    method: uploadMethod,
    headers: uploadHeaders,
    body: Buffer.from(await file.arrayBuffer()),
  });

  if (!uploadRes.ok) {
    return NextResponse.json({ ok: false, error: "Storage upload failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, key });
}
