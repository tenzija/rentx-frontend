import { isAuthedServer } from "@/lib/auth-server";
import DashboardShell from "@/components/dashboard/DashboardShell";

export default async function Page() {
  const authed = await isAuthedServer();
  return <DashboardShell initialAuthed={authed} />;
}
