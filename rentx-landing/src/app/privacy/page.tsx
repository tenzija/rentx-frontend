import type { Metadata } from "next";
import { Database, Globe, Lock, Shield } from "lucide-react";
import { cookies } from "next/headers";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Privacy Policy | RealChainX",
  description:
    "How RealChainX collects, uses, secures, and protects personal information across the RentX platform.",
};

export default async function PrivacyPage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  const principles = [
    {
      icon: Database,
      title: locale === "sr" ? "Minimalno prikupljanje" : "Minimal collection",
      text:
        locale === "sr"
          ? "Prikupljamo samo informacije potrebne za oglase, pristup listi cekanja, podrsku i bezbednost naloga."
          : "We collect only the information needed to operate listings, waitlist access, support, and account security.",
    },
    {
      icon: Shield,
      title: locale === "sr" ? "Namenska upotreba" : "Purpose-bound usage",
      text:
        locale === "sr"
          ? "Licni podaci se koriste za operacije platforme, prevenciju prevara, pravne obaveze i unapredjenje usluge."
          : "Personal data is used for platform operations, fraud prevention, legal obligations, and service improvements.",
    },
    {
      icon: Lock,
      title: locale === "sr" ? "Bezbednosne kontrole" : "Security controls",
      text:
        locale === "sr"
          ? "Osetljivi tokovi su zasticeni pristupom po ulogama, bezbednim prenosom i kontinuiranim monitoringom."
          : "Sensitive workflows are protected with role-based access, transport security, and ongoing monitoring.",
    },
    {
      icon: Globe,
      title: locale === "sr" ? "Transparentni transferi" : "Transparent transfers",
      text:
        locale === "sr"
          ? "Kada se podaci obradjuju kroz vise regiona, primenjujemo zastite u skladu sa vazecim okvirima privatnosti."
          : "When data is processed across regions, we use safeguards required by applicable privacy frameworks.",
    },
  ];

  return (
    <FooterPageLayout
      currentRoute="/privacy"
      locale={locale}
      eyebrow={locale === "sr" ? "Politika" : "Policy"}
      title={locale === "sr" ? "Politika privatnosti" : "Privacy Policy"}
      description={
        locale === "sr"
          ? "Poslednje azuriranje: 27. februar 2026. Ovaj rezime objasnjava nas aktuelni pristup obradi podataka na landing i dashboard povrsinama."
          : "Last updated: February 27, 2026. This summary explains our current data handling approach for the landing and dashboard surfaces."
      }
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {principles.map((item) => {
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
          {locale === "sr" ? "Podaci koje prikupljamo" : "Information We Collect"}
        </h2>
        <ul className="rx-muted mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            {locale === "sr"
              ? "Kontakt podaci dostavljeni kroz listu cekanja ili zahteve za podrsku."
              : "Contact details provided via waitlist or support requests."}
          </li>
          <li>
            {locale === "sr"
              ? "Identifikatori naloga i wallet-a koji se koriste za autentikaciju i zastitu integriteta platforme."
              : "Account and wallet-related identifiers used for authentication and platform integrity."}
          </li>
          <li>
            {locale === "sr"
              ? "Podaci o koriscenju kao sto su posecene stranice, dogadjaji interakcije i metapodaci zahteva."
              : "Usage data such as pages viewed, interaction events, and request metadata."}
          </li>
          <li>
            {locale === "sr"
              ? "Evidencije uskladjenosti potrebne za kontrole prevara i regulatorne obaveze specificne za jurisdikciju."
              : "Compliance records required for fraud controls and jurisdiction-specific obligations."}
          </li>
        </ul>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">
          {locale === "sr" ? "Kako koristimo podatke" : "How We Use Information"}
        </h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          {locale === "sr"
            ? "Licne podatke koristimo za isporuku usluga, odrzavanje pouzdanosti platforme, komunikaciju o azuriranjima proizvoda i zastitu korisnika i partnera od zloupotrebe. Ne prodajemo licne podatke. Ako se svrhe obrade znacajno promene, azuriramo ovu stranicu i sva potrebna obavestenja."
            : "We use personal data to deliver services, maintain platform reliability, communicate product updates, and protect users and partners against abuse. We do not sell personal data. If processing purposes materially change, we update this page and any required notices."}
        </p>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">
          {locale === "sr" ? "Zadrzavanje, prava i kontakt" : "Retention, Rights, and Contact"}
        </h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          {locale === "sr"
            ? "Podaci se cuvaju samo onoliko dugo koliko je potrebno za isporuku usluge, pravnu uskladjenost i resavanje sporova. Mozete zatraziti pristup, ispravku, brisanje ili izvoz podataka gde je to dozvoljeno zakonom. Kontaktirajte "
            : "Data is retained only as long as needed for service delivery, legal compliance, and dispute handling. You may request access, correction, deletion, or export of your data where permitted by law. Contact "}
          <a className="text-[color:var(--gold)] hover:underline" href="mailto:privacy@realchainx.net">
            privacy@realchainx.net
          </a>{" "}
          {locale === "sr" ? "za zahteve u vezi privatnosti." : "for privacy requests."}
        </p>
      </section>
    </FooterPageLayout>
  );
}
