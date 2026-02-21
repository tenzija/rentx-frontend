import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import ProfileShell from "@/components/profile/ProfileShell";

export default async function Page({ params }: { params: Promise<{ page: string }> }) {
  const { page: rawPage } = await params;
  const authed = await isAuthedServer();
  const parsedPage = Number.parseInt(rawPage, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;
  const nextPath = page <= 1 ? "/profile/nfts" : `/profile/nfts/${page}`;

  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (page <= 1) {
    redirect("/profile/nfts");
  }

  return <ProfileShell activeTab="nfts" currentPage={page} initialAuthed={authed} />;
}
