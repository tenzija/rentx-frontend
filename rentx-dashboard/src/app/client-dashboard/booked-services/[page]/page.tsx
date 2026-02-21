import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import ClientDashboardShell from "@/components/client-dashboard/ClientDashboardShell";

export default async function Page({ params }: { params: Promise<{ page: string }> }) {
  const { page: rawPage } = await params;
  const authed = await isAuthedServer();
  const parsedPage = Number.parseInt(rawPage, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;
  const nextPath = page <= 1 ? "/client-dashboard/booked-services" : `/client-dashboard/booked-services/${page}`;

  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
  }

  if (page <= 1) {
    redirect("/client-dashboard/booked-services");
  }

  return <ClientDashboardShell activeTab="booked-services" currentPage={page} initialAuthed={authed} />;
}
