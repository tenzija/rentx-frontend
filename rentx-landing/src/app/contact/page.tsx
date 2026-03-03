import type { Metadata } from "next";
import { Clock3, Headphones, Mail, MessageSquareText, Users } from "lucide-react";
import { cookies } from "next/headers";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Contact | RealChainX",
  description:
    "Contact RealChainX for support, partnerships, and product inquiries related to RentX landing and dashboard experiences.",
};

export default async function ContactPage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  const channels = [
    {
      icon: Mail,
      title: locale === "sr" ? "Opsti upiti" : "General",
      detail: "hello@realchainx.net",
      href: "mailto:hello@realchainx.net",
      note:
        locale === "sr"
          ? "Pitanja o proizvodu, informacije o lansiranju i pregled platforme."
          : "Product questions, launch details, and platform overviews.",
    },
    {
      icon: Headphones,
      title: locale === "sr" ? "Podrska" : "Support",
      detail: "support@realchainx.net",
      href: "mailto:support@realchainx.net",
      note:
        locale === "sr"
          ? "Problemi sa nalogom, pomoc pri rezervacijama i dashboard tokovima."
          : "Account issues, booking flow help, and dashboard troubleshooting.",
    },
    {
      icon: Users,
      title: locale === "sr" ? "Partnerstva" : "Partnerships",
      detail: "partners@realchainx.net",
      href: "mailto:partners@realchainx.net",
      note:
        locale === "sr"
          ? "Onboarding agencija, integracije i inicijative za sirenje trzista."
          : "Agency onboarding, integrations, and market expansion initiatives.",
    },
  ];

  return (
    <FooterPageLayout
      currentRoute="/contact"
      locale={locale}
      eyebrow={locale === "sr" ? "Kontakt" : "Contact"}
      title={locale === "sr" ? "Kontaktirajte RealChainX tim" : "Reach The RealChainX Team"}
      description={
        locale === "sr"
          ? "Brzo odgovaramo na operativne, pravne i partnerske upite. Izaberite kanal koji najbolje odgovara vasem zahtevu."
          : "We respond quickly to operational, legal, and partnership requests. Use the channel that best matches your request type."
      }
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {channels.map((channel) => {
          const Icon = channel.icon;
          return (
            <article key={channel.title} className="rx-card p-6">
              <div
                className="grid h-10 w-10 place-items-center rounded-2xl"
                style={{
                  background: "linear-gradient(135deg, var(--gold), var(--gold2))",
                  color: "#0A0A0B",
                }}
              >
                <Icon size={18} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">{channel.title}</h2>
              <a
                href={channel.href}
                className="mt-2 inline-flex text-sm font-medium text-[color:var(--gold)] transition hover:opacity-90"
              >
                {channel.detail}
              </a>
              <p className="rx-muted mt-3 text-sm leading-relaxed">{channel.note}</p>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="rx-card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold font-display">
            <Clock3 size={18} /> {locale === "sr" ? "Vreme odgovora" : "Response Window"}
          </h2>
          <p className="rx-muted mt-3 text-sm leading-relaxed">
            {locale === "sr"
              ? "Standardno vreme odgovora je do 1 radnog dana za opste upite i podrsku. Partnerski i pravni upiti se obicno obradjuju u roku od 2 radna dana."
              : "Standard response time is within 1 business day for general and support requests. Partnership and legal inquiries are typically answered within 2 business days."}
          </p>
        </article>
        <article className="rx-card p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold font-display">
            <MessageSquareText size={18} /> {locale === "sr" ? "Preporuceni detalji" : "Preferred Details"}
          </h2>
          <ul className="rx-muted mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
            <li>
              {locale === "sr"
                ? "Vase puno ime i kompanija (ako je primenljivo)."
                : "Your full name and company (if applicable)."}
            </li>
            <li>
              {locale === "sr"
                ? "Putanja i funkcionalnost na koju se pozivate."
                : "The route and feature you are referencing."}
            </li>
            <li>
              {locale === "sr"
                ? "Relevantan identifikator transakcije ili rezervacije."
                : "Any relevant transaction or booking identifier."}
            </li>
            <li>
              {locale === "sr"
                ? "Jasan opis problema ili cilja partnerstva."
                : "A clear statement of the issue or partnership goal."}
            </li>
          </ul>
        </article>
      </section>
    </FooterPageLayout>
  );
}
