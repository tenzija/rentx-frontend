import RegisterForm from "@/components/auth/RegisterForm";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;

  const nextPath =
    typeof sp?.next === "string" && sp.next.trim().length > 0
      ? sp.next
      : "/dashboard";

  return <RegisterForm nextPath={nextPath} />;
}
