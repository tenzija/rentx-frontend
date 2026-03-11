import type { Metadata } from "next";
import { CircleCheck, Scale, Wallet, ShieldAlert } from "lucide-react";
import { cookies } from "next/headers";
import FooterPageLayout from "@/components/footer-pages/FooterPageLayout";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Terms of Service | RealChainX",
  description:
    "Terms governing use of RealChainX services, including account responsibilities, platform conduct, and transaction limitations.",
};

export default async function TermsPage() {
  const cookieStore = await cookies();
  const locale = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  const highlights = [
    {
      icon: Scale,
      title: locale === "sr" ? "Koriscenje usluge" : "Use of service",
      text:
        locale === "sr"
          ? "Koriscenjem RealChainX platforme prihvatate zakonitu upotrebu, tacne informacije i uskladjenost sa primenjivim propisima."
          : "Using RealChainX means you agree to lawful use, honest information, and compliance with applicable regulations.",
    },
    {
      icon: Wallet,
      title: locale === "sr" ? "Odgovornost za transakcije" : "Transaction responsibility",
      text:
        locale === "sr"
          ? "Korisnici ostaju odgovorni za bezbednost wallet-a, network fee i proveru odredisnih adresa pre zavrsetka transakcije."
          : "Users remain responsible for wallet custody, network fees, and validating destination addresses before settlement.",
    },
    {
      icon: ShieldAlert,
      title: locale === "sr" ? "Rizici i ogranicenja" : "Risk and limitations",
      text:
        locale === "sr"
          ? "Vrednosti digitalnih sredstava i uslovi mreze mogu brzo da se menjaju; dostupnost platforme je bez garantovanog uptime-a."
          : "Digital asset values and network conditions can change rapidly; platform availability is provided without guaranteed uptime.",
    },
    {
      icon: CircleCheck,
      title: locale === "sr" ? "Standardi partnera" : "Partner standards",
      text:
        locale === "sr"
          ? "Partneri za nekretnine moraju obezbediti tacne detalje oglasa i odrzavati jasnu komunikaciju tokom toka rezervacije."
          : "Property partners must provide accurate listing details and maintain clear communication through the booking flow.",
    },
  ];

  return (
    <FooterPageLayout
      currentRoute="/terms"
      locale={locale}
      eyebrow={locale === "sr" ? "Pravno" : "Legal"}
      title={locale === "sr" ? "Uslovi koriscenja" : "Terms of Service"}
      description={
        locale === "sr"
          ? "Poslednje azuriranje: 27. februar 2026. Ovi uslovi opisuju ocekivanja za naloge, platformu i transakcije korisnika i partnera RealChainX-a."
          : "Last updated: February 27, 2026. These terms outline account, platform, and transactional expectations for RealChainX users and partners."
      }
    >
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {highlights.map((item) => {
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
          {locale === "sr" ? "Osnovni uslovi" : "Core Terms"}
        </h2>
        <ul className="rx-muted mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            {locale === "sr"
              ? "Nalozi moraju biti kreirani sa tacnim informacijama i bezbednim akreditivima."
              : "Accounts must be created with accurate information and secured credentials."}
          </li>
          <li>
            {locale === "sr"
              ? "Oglasi i rezervacije podlozni su potvrdi partnera i zahtevima pravne dokumentacije."
              : "Listings and bookings are subject to partner confirmation and legal documentation requirements."}
          </li>
          <li>
            {locale === "sr"
              ? "Korisnici su odgovorni za poreske, izvestajne i pravne obaveze vezane za njihove transakcije."
              : "Users are responsible for tax, reporting, and legal obligations tied to their transactions."}
          </li>
          <li>
            {locale === "sr"
              ? "Zloupotreba, prevara i neovlasceno koriscenje platforme mogu dovesti do suspenzije ili ukidanja naloga."
              : "Abusive behavior, fraud, and unauthorized platform use may result in suspension or termination."}
          </li>
        </ul>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">
          {locale === "sr" ? "Bez finansijskog ili pravnog saveta" : "No Financial or Legal Advice"}
        </h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          {locale === "sr"
            ? "Sadrzaj na RealChainX platformi je informativne prirode i ne predstavlja pravni, poreski ili investicioni savet. Korisnici treba da potraze nezavisan profesionalni savet pre donosenja odluka velike vrednosti."
            : "Content on RealChainX is provided for informational purposes and does not constitute legal, tax, or investment advice. Users should obtain independent professional advice before making high-value decisions."}
        </p>
      </section>

      <section className="rx-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold font-display">
          {locale === "sr" ? "Pitanja o uslovima" : "Questions About Terms"}
        </h2>
        <p className="rx-muted mt-4 text-sm leading-relaxed">
          {locale === "sr" ? "Pravne upite mozete poslati na " : "Legal inquiries can be sent to "}
          <a className="text-[color:var(--gold)] hover:underline" href="mailto:legal@realchainx.net">
            legal@realchainx.net
          </a>
          {locale === "sr"
            ? ". Nastavak koriscenja platforme nakon azuriranja politika predstavlja prihvatanje izmenjenih uslova."
            : ". Continued use of the platform after policy updates constitutes acceptance of revised terms."}
        </p>
      </section>
    </FooterPageLayout>
  );
}
