import LoginForm from "@/components/auth/LoginForm";

function safeNext(raw: unknown) {
  if (typeof raw !== "string") return "/dashboard";
  // allow only internal paths
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export default function Page({
  searchParams,
}: {
  searchParams?: { next?: string };
}) {
  const nextUrl = safeNext(searchParams?.next);
  return <LoginForm nextUrl={nextUrl} />;
}
