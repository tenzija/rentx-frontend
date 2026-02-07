import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./auth";

export async function isAuthedServer(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE)?.value === "1";
}
