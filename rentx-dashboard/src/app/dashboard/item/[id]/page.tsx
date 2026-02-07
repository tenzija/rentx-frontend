import { redirect } from "next/navigation";
import { isAuthedServer } from "@/lib/auth-server";
import { CATALOG, TabKey } from "@/lib/catalog";

function findItem(id: string) {
  const keys = Object.keys(CATALOG) as TabKey[];
  for (const k of keys) {
    const found = CATALOG[k].find((x) => x.id === id);
    if (found) return found;
  }
  return null;
}

export default async function Page({ params }: { params: { id: string } }) {
  const authed = await isAuthedServer();
  if (!authed) {
    redirect(`/auth/login?next=${encodeURIComponent(`/dashboard/item/${params.id}`)}`);
  }

  const item = findItem(params.id);
  if (!item) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-[color:var(--bg)]">
      <div className="rx-container py-10">
        <div className="rx-card p-8">
          <h1 className="text-3xl font-semibold tracking-tight font-display">
            {item.title}
          </h1>
          <p className="rx-muted mt-2">
            {item.location} • {item.subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
