import "server-only";
import type { NextResponse } from "next/server";

export const BACKEND_API_URL = process.env.BACKEND_API_URL ?? "http://localhost:4000";

export function toBackend(path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_API_URL}${p}`;
}

/**
 * Calls backend and forwards request cookies (needed for refresh/logout where refresh_token cookie is used).
 */
export async function callBackend(req: Request, backendPathWithQuery: string, init: RequestInit) {
  const url = toBackend(backendPathWithQuery);

  const headers = new Headers(init.headers ?? {});
  const cookie = req.headers.get("cookie");
  if (cookie && !headers.has("cookie")) headers.set("cookie", cookie);

  // optional: forward user-agent
  const ua = req.headers.get("user-agent");
  if (ua) headers.set("user-agent", ua);

  return fetch(url, {
    ...init,
    headers,
    redirect: "manual",
  });
}

/**
 * Append Set-Cookie headers from backend response to Next response.
 * (Needed so backend refresh_token cookie reaches the browser)
 */
export function forwardSetCookies(backendRes: Response, nextRes: NextResponse) {
  const anyHeaders = backendRes.headers as any;

  const setCookies: string[] =
    typeof anyHeaders.getSetCookie === "function"
      ? anyHeaders.getSetCookie()
      : (() => {
          const v = backendRes.headers.get("set-cookie");
          return v ? [v] : [];
        })();

  for (const c of setCookies) {
    nextRes.headers.append("set-cookie", c);
  }
}

export function cookieSecureFlag() {
  return process.env.NODE_ENV === "production";
}
