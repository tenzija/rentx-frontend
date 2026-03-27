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

export function getSetCookieHeaders(backendRes: Response): string[] {
  const anyHeaders = backendRes.headers as any;

  const setCookies: string[] =
    typeof anyHeaders.getSetCookie === "function"
      ? anyHeaders.getSetCookie()
      : (() => {
          const v = backendRes.headers.get("set-cookie");
          return v ? [v] : [];
        })();

  return setCookies;
}

export function extractSetCookieValue(backendRes: Response, cookieName: string): string | null {
  const cookieToken = `${cookieName.toLowerCase()}=`;
  for (const setCookie of getSetCookieHeaders(backendRes)) {
    const normalized = setCookie.toLowerCase();
    const startIndex = normalized.indexOf(cookieToken);
    if (startIndex < 0) continue;

    const valueStart = startIndex + cookieToken.length;
    const valueEnd = setCookie.indexOf(";", valueStart);
    const rawValue = setCookie.slice(valueStart, valueEnd < 0 ? setCookie.length : valueEnd).trim();
    if (!rawValue) return null;

    const unquoted =
      rawValue.startsWith("\"") && rawValue.endsWith("\"") && rawValue.length >= 2
        ? rawValue.slice(1, -1)
        : rawValue;

    try {
      return decodeURIComponent(unquoted);
    } catch {
      return unquoted;
    }
  }
  return null;
}

/**
 * Append Set-Cookie headers from backend response to Next response.
 * (Needed so backend refresh_token cookie reaches the browser)
 */
export function forwardSetCookies(backendRes: Response, nextRes: NextResponse) {
  for (const c of getSetCookieHeaders(backendRes)) {
    nextRes.headers.append("set-cookie", c);
  }
}

export function cookieSecureFlag() {
  return process.env.NODE_ENV === "production";
}
