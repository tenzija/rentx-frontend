import type { Metadata } from "next";
import { Building2, Globe2, Handshake, ShieldCheck, Wallet } from "lucide-react";
import { cookies } from "next/headers";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Partners | RealChainX",
  description:
    "Partner with RealChainX as an agency, property owner, or service provider and scale crypto-ready real estate operations.",
};

export default async function PartnersPage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  const partnerBenefits = [
    {
      icon: Building2,
      title: locale === "sr" ? "Alati za operatere nekretnina" : "Property operator toolkit",
      text:
        locale === "sr"
          ? "Upravljajte inventarom, statusima rezervacija i onboarding-om kroz cist interfejs napravljen za brzinu izvrsavanja."
          : "Manage inventory, reservation states, and onboarding with a clean interface built for execution speed.",
    },
    {
      icon: Wallet,
      title: locale === "sr" ? "Finaliziranje transakcija uz kripto" : "Crypto-enabled settlement",
      text:
        locale === "sr"
          ? "Podrzite moderne preference placanja uz proces koji ostaje jasan i za mainstream zakupce i kupce."
          : "Support modern payment preferences while keeping the process understandable for mainstream renters and buyers.",
    },
    {
      icon: ShieldCheck,
      title: locale === "sr" ? "Kontrole usmerene na poverenje" : "Trust-first controls",
      text:
        locale === "sr"
          ? "Iskoristite tokove verifikacije, transparentne statuse i proverljive vremenske linije transakcija."
          : "Leverage verification workflows, transparent status updates, and auditable transaction timelines.",
    },
    {
      icon: Globe2,
      title: locale === "sr" ? "Od regiona do globalnog" : "Regional to global scale",
      text:
        locale === "sr"
          ? "Pokrenite u jednom trzistu, zatim ponovite operativne obrasce u novim geografijama bez redizajna tokova."
          : "Launch in one market, then replicate operational patterns across additional geographies without redesigning flows.",
    },
  ];

  const partnerTracks = [
    {
      title: locale === "sr" ? "Partnerske agencije" : "Agency Partners",
      description:
        locale === "sr"
          ? "Najbolje za agencije kojima je potrebno portfolio upravljanje oglasima i koordinacija rezervacija."
          : "Best for brokerages and agencies that need portfolio-level listing management and booking coordination.",
    },
    {
      title: locale === "sr" ? "Vlasnici nekretnina" : "Property Owners",
      description:
        locale === "sr"
          ? "Najbolje za samostalne vlasnike kojima treba pojednostavljen prijem zakupaca ili kupaca uz kripto opcije."
          : "Best for independent owners that want streamlined tenant or buyer intake with crypto-first options.",
    },
    {
      title: locale === "sr" ? "Integratori servisa" : "Service Integrators",
      description:
        locale === "sr"
          ? "Najbolje za escrow, compliance i data dobavljace koji se integrisu u RealChainX ciklus transakcija."
          : "Best for escrow, compliance, and data vendors integrating into the RealChainX transaction lifecycle.",
    },
  ];

  return (
    <FooterPageLayout
      currentRoute="/partners"
      locale={locale}
      eyebrow={locale === "sr" ? "Partnerstva" : "Partnerships"}
      title={
        locale === "sr"
          ? "Gradite buducnost kripto nekretnina sa nama"
          : "Build The Future Of Crypto Real Estate With Us"
      }
      description={
        locale === "sr"
          ? "RealChainX saradjuje sa agencijama, vlasnicima i infrastrukturnim partnerima kako bi isporucio premium iskustva transakcija na razlicitim trzistima."
          : "RealChainX partners with agencies, owners, and infrastructure providers to deliver premium transaction experiences across markets."
      }
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {partnerBenefits.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rx-card p-6">
              <div className="flex items-start gap-3">
                <div
                  className="grid h-10 w-10 place-items-center rounded-2xl"
                  style={{
                    background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                    color: "#0A0A0B",
                  }}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <p className="rx-muted mt-2 text-sm leading-relaxed">{item.text}</p>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">
          {locale === "sr" ? "Partnerski modeli" : "Partner Tracks"}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {partnerTracks.map((track) => (
            <article key={track.title} className="rounded-2xl border border-[color:var(--border)] p-5">
              <h3 className="text-base font-semibold">{track.title}</h3>
              <p className="rx-muted mt-2 text-sm leading-relaxed">{track.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-semibold font-display">
              {locale === "sr" ? "Pokrenite partnerski razgovor" : "Start A Partnership Conversation"}
            </h2>
            <p className="rx-muted mt-2 text-sm leading-relaxed">
              {locale === "sr"
                ? "Podelite vas portfolio, fokus trzista ili integracione mogucnosti. Uskladicemo scoped onboarding plan sa vasim timom."
                : "Share your portfolio, market focus, or integration capability. We will coordinate a scoped onboarding path with your team."}
            </p>
          </div>
          <a className="rx-btn rx-btn-primary whitespace-nowrap" href="mailto:partnerships@realchainx.net">
            <Handshake size={16} /> {locale === "sr" ? "Kontaktiraj partnerski tim" : "Contact partners team"}
          </a>
        </div>
      </section>
    </FooterPageLayout>
  );
}
