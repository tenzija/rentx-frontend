import "server-only";

export const BACKEND_API_URL =
  process.env.BACKEND_API_URL ?? "http://localhost:4000";

export function toBackend(path: string) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_API_URL}${p}`;
}

/**
 * Calls backend and forwards request cookies.
 */
export async function callBackend(
  req: Request,
  backendPathWithQuery: string,
  init: RequestInit
) {
  const url = toBackend(backendPathWithQuery);

  const headers = new Headers(init.headers ?? {});
  const cookie = req.headers.get("cookie");
  if (cookie && !headers.has("cookie")) headers.set("cookie", cookie);

  const ua = req.headers.get("user-agent");
  if (ua) headers.set("user-agent", ua);

  return fetch(url, {
    ...init,
    headers,
    redirect: "manual",
  });
}
