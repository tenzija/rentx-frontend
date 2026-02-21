import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import ClientDashboardShell from "@/components/client-dashboard/ClientDashboardShell";

export default async function Page() {
  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent("/client-dashboard/booked-services")}`);
  }

  return <ClientDashboardShell activeTab="booked-services" currentPage={1} initialAuthed={authed} />;
}
