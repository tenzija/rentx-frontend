import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./auth";
import { BACKEND_API_URL } from "./backend-server";

export async function isAuthedServer(): Promise<boolean> {
  const cookieStore = await cookies();
  if (cookieStore.get(SESSION_COOKIE)?.value === "1") return true;

  // Fallback: verify auth from backend refresh cookie even if session marker is missing/stale.
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
    .join("; ");

  if (!cookieHeader) return false;

  try {
    const refreshRes = await fetch(`${BACKEND_API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { cookie: cookieHeader },
      cache: "no-store",
      redirect: "manual",
    });
    return refreshRes.ok;
  } catch {
    return false;
  }
}
