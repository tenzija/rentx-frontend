import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import ProfileShell from "@/components/profile/ProfileShell";

export default async function Page() {
  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent("/profile/bookings")}`);
  }

  return <ProfileShell activeTab="bookings" currentPage={1} initialAuthed={authed} />;
}
