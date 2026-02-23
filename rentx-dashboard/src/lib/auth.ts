export const SESSION_COOKIE = "rentx_session";
export const ACCESS_COOKIE = "rentx_access_token"; // httpOnly access token (set by BFF)
export const USER_PROFILE_COOKIE = "rentx_user_profile"; // readable profile snapshot for client hydration

export type AuthUserProfile = {
  id: string;
  email: string;
  role: string;
  emailVerified: boolean;
  wallet_address?: string | null;
};

export function sanitizeAuthUserProfile(value: unknown): AuthUserProfile | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;

  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  if (!email) return null;

  const id = typeof raw.id === "string" ? raw.id : String(raw.id ?? "");
  const role = typeof raw.role === "string" ? raw.role : String(raw.role ?? "");
  const emailVerified = Boolean(raw.emailVerified);
  const wallet_address =
    raw.wallet_address == null ? null : typeof raw.wallet_address === "string" ? raw.wallet_address : String(raw.wallet_address);

  return {
    id,
    email,
    role,
    emailVerified,
    wallet_address,
  };
}

export function serializeAuthUserProfileCookie(user: AuthUserProfile): string {
  // Let the framework handle cookie encoding.
  return JSON.stringify(user);
}

export function deserializeAuthUserProfileCookie(value?: string | null): AuthUserProfile | null {
  if (!value) return null;
  const candidates = [value];
  try {
    candidates.push(decodeURIComponent(value));
  } catch {}
  try {
    candidates.push(decodeURIComponent(decodeURIComponent(value)));
  } catch {}

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const user = sanitizeAuthUserProfile(parsed);
      if (user) return user;
    } catch {}
  }
  return null;
}
