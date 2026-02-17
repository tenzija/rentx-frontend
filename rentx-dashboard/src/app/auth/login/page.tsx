import LoginForm from "@/components/auth/LoginForm";

function safeNext(raw: unknown) {
  if (typeof raw !== "string") return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const nextUrl = safeNext(sp?.next);
  return <LoginForm nextUrl={nextUrl} />;
}
