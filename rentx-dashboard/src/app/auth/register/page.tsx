import RegisterForm from "@/components/auth/RegisterForm";

export default function Page({
  searchParams,
}: {
  searchParams?: { next?: string };
}) {
  const nextPath =
    typeof searchParams?.next === "string" && searchParams.next.trim().length > 0
      ? searchParams.next
      : "/dashboard";

  return <RegisterForm nextPath={nextPath} />;
}
