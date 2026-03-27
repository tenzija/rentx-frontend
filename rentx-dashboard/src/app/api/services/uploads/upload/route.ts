import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { ACCESS_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { callBackend, cookieSecureFlag, extractSetCookieValue, forwardSetCookies } from "@/lib/backend-server";

const ALLOWED_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const runtime = "nodejs";

type PresignPayload = {
  key?: string;
  uploadUrl?: string;
  method?: string;
  requiredHeaders?: Record<string, string>;
  error?: string;
};

function resolveAccessToken(value: unknown) {
  if (typeof value !== "string") return null;
  const token = value.trim();
  return token.length > 10 ? token : null;
}

function resolveAccessTokenFromResponse(backendRes: Response) {
  return resolveAccessToken(extractSetCookieValue(backendRes, "access_token"));
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  let accessToken = resolveAccessToken(cookieStore.get(ACCESS_COOKIE)?.value ?? cookieStore.get("access_token")?.value);
  let refreshRes: Response | null = null;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Missing file" }, { status: 400 });
  }

  const contentType = String(file.type ?? "").trim().toLowerCase();
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    return NextResponse.json({ ok: false, error: "Unsupported image content type" }, { status: 400 });
  }

  async function presignWithToken(token?: string | null) {
    const headers = new Headers({ "content-type": "application/json" });
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
      headers.set("x-access-token", token);
    }

    return callBackend(req, "/api/services/uploads/presign", {
      method: "POST",
      headers,
      body: JSON.stringify({ contentType }),
    });
  }

  if (!accessToken) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) accessToken = refreshedAccessToken;
    }
  }

  let presignRes = await presignWithToken(accessToken);
  if ((presignRes.status === 401 || presignRes.status === 403) && !refreshRes) {
    refreshRes = await callBackend(req, "/api/auth/refresh", { method: "POST" });
    if (refreshRes.ok) {
      const refreshData = (await refreshRes.json().catch(() => ({}))) as { accessToken?: unknown };
      const refreshedAccessToken = resolveAccessToken(refreshData.accessToken) ?? resolveAccessTokenFromResponse(refreshRes);
      if (refreshedAccessToken) {
        accessToken = refreshedAccessToken;
        presignRes = await presignWithToken(accessToken);
      }
    }
  }

  const presignData = (await presignRes.json().catch(() => ({}))) as PresignPayload;

  if (!presignRes.ok) {
    const res = NextResponse.json(
      { ok: false, error: String(presignData.error ?? "Failed to create upload URL") },
      { status: presignRes.status }
    );
    if (refreshRes) {
      forwardSetCookies(refreshRes, res);
    }
    forwardSetCookies(presignRes, res);
    if (accessToken) {
      res.cookies.set(ACCESS_COOKIE, accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 15,
      });
    }
    return res;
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
    const res = NextResponse.json({ ok: false, error: "Storage upload failed" }, { status: 502 });
    if (refreshRes) {
      forwardSetCookies(refreshRes, res);
    }
    forwardSetCookies(presignRes, res);
    if (accessToken) {
      res.cookies.set(ACCESS_COOKIE, accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: cookieSecureFlag(),
        path: "/",
        maxAge: 60 * 15,
      });
    }
    return res;
  }

  const res = NextResponse.json({ ok: true, key });
  if (refreshRes) {
    forwardSetCookies(refreshRes, res);
  }
  forwardSetCookies(presignRes, res);
  if (accessToken) {
    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecureFlag(),
      path: "/",
      maxAge: 60 * 15,
    });
  }
  res.cookies.set(SESSION_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: cookieSecureFlag(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
